import { createHash, randomBytes } from "node:crypto";
import type postgres from "postgres";
import { z } from "zod";
import { dummyPasswordHash, verifyPassword } from "./password.js";
import { type AdminPrincipal, permissionKeys, permissionsFor } from "./permissions.js";

const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const principalSchema = z.object({
  id: z.uuid(),
  account: z.string(),
  is_super_admin: z.number(),
});
/** 组装独立管理员登录、会话和账号仓储。 */
export function adminIdentity(sql: postgres.Sql) {
  const rolesFor = async (id: string) => {
    const rows =
      await sql`select r.id,r.permissions from admin_roles r join admin_user_roles ur on ur.role_id=r.id where ur.administrator_id=${id}`;
    return z.array(z.object({ id: z.uuid(), permissions: z.array(z.string()) })).parse(rows);
  };
  return {
    async login(account: string, password: string) {
      const [limit] =
        await sql`insert into admin_login_limits(subject_hash,attempts,reset_at) values (${hash(account)},1,now()+interval '15 minutes') on conflict(subject_hash) do update set attempts=case when admin_login_limits.reset_at<now() then 1 else admin_login_limits.attempts+1 end,reset_at=case when admin_login_limits.reset_at<now() then now()+interval '15 minutes' else admin_login_limits.reset_at end returning attempts`;
      if (Number(limit?.attempts) > 8) return null;
      const [row] =
        await sql`select id,account,password_hash,is_super_admin from admin_users where account=${account} and disabled_at is null`;
      const valid = await verifyPassword(
        password,
        typeof row?.password_hash === "string" ? row.password_hash : dummyPasswordHash,
      );
      if (!row || !valid) return null;
      const token = randomBytes(32).toString("base64url");
      await sql.begin(async (tx) => {
        const saved =
          await tx`insert into admin_sessions(token_hash,administrator_id,expires_at) select ${hash(token)},id,now()+interval '4 hours' from admin_users where id=${row.id} and password_hash=${row.password_hash} and disabled_at is null returning administrator_id`;
        if (!saved.length) throw new Error("AUTH_CHANGED");
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${row.id},'admin.login',${row.id})`;
      });
      return token;
    },
    async authenticate(token: string | undefined) {
      if (!token || !/^[\w-]{43}$/.test(token)) return null;
      const [row] =
        await sql`select u.id,u.account,u.is_super_admin from admin_sessions s join admin_users u on u.id=s.administrator_id where s.token_hash=${hash(token)} and s.expires_at>now() and u.disabled_at is null`;
      if (!row) return null;
      const data = principalSchema.parse(row);
      const principal: AdminPrincipal = {
        id: data.id,
        account: data.account,
        isSuperAdmin: data.is_super_admin === 1,
      };
      return {
        ...principal,
        permissions: await permissionsFor(principal, await rolesFor(principal.id)),
      };
    },
    async logout(token: string | undefined) {
      if (token) await sql`delete from admin_sessions where token_hash=${hash(token)}`;
    },
    async users() {
      return sql`select u.id,u.account,u.is_super_admin,u.disabled_at,u.created_at,coalesce(json_agg(ur.role_id) filter(where ur.role_id is not null),'[]') as role_ids from admin_users u left join admin_user_roles ur on ur.administrator_id=u.id group by u.id order by u.created_at`;
    },
    async roles() {
      return sql`select r.id,r.name,r.description,r.permissions,r.created_at,(select count(*)::int from admin_user_roles ur where ur.role_id=r.id) as member_count from admin_roles r order by r.created_at`;
    },
    ...adminAccountWrites(sql),
    async deleteRole(actor: string, id: string) {
      return sql.begin(async (tx) => {
        await tx`delete from admin_roles where id=${id}`; // 外键拒绝删除仍分配给管理员的角色。
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.role.delete',${id})`;
        return { saved: true };
      });
    },
  };
}
export type AdminIdentity = ReturnType<typeof adminIdentity>;

function adminAccountWrites(sql: postgres.Sql) {
  return {
    async saveUser(
      actor: string,
      existingId: string | undefined,
      input: {
        account: string;
        passwordHash?: string;
        enabled: boolean;
        roleIds: string[];
      },
    ) {
      return sql.begin(async (tx) => {
        let id = existingId;
        await assertEditableUser(tx, actor, id, input.enabled);
        const disabledAt = input.enabled ? null : new Date();
        id = await saveIdentity(tx, id, input.account, disabledAt, input.passwordHash);
        await tx`delete from admin_user_roles where administrator_id=${id}`;
        for (const roleId of new Set(input.roleIds))
          await tx`insert into admin_user_roles(administrator_id,role_id) values (${id},${roleId})`;
        if (input.passwordHash || !input.enabled)
          await tx`delete from admin_sessions where administrator_id=${id}`;
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.user.save',${id})`;
        return { id };
      });
    },
    async setEnabled(actor: string, id: string, enabled: boolean) {
      return sql.begin(async (tx) => {
        const [u] = await tx`select id,is_super_admin from admin_users where id=${id} for update`;
        if (!u || u.is_super_admin === 1 || id === actor) throw new Error("ADMIN_PROTECTED");
        await tx`update admin_users set disabled_at=${enabled ? null : new Date()} where id=${id}`;
        if (!enabled) await tx`delete from admin_sessions where administrator_id=${id}`;
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.user.status',${id})`;
        return { saved: true };
      });
    },
    async deleteUser(actor: string, id: string) {
      return sql.begin(async (tx) => {
        const [u] = await tx`select id,is_super_admin from admin_users where id=${id} for update`;
        if (!u || u.is_super_admin === 1 || id === actor) throw new Error("ADMIN_PROTECTED");
        // 停用账号并保留操作审计对应的身份。
        await tx`update admin_users set disabled_at=now() where id=${id}`;
        await tx`delete from admin_sessions where administrator_id=${id}`;
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.user.disable',${id})`;
        return { saved: true };
      });
    },
    async saveRole(
      actor: string,
      existingId: string | undefined,
      input: { name: string; description: string; permissions: string[] },
    ) {
      const permissions = [...new Set(input.permissions)];
      if (
        permissions.some(
          (p) =>
            !permissionKeys.includes(p) ||
            (p.includes(":") && !permissions.includes(p.split(":")[0] ?? "")),
        )
      )
        throw new Error("INVALID_PERMISSIONS");
      return sql.begin(async (tx) => {
        let id = existingId;
        if (id) {
          const rows =
            await tx`update admin_roles set name=${input.name},description=${input.description},permissions=${tx.json(permissions)} where id=${id} returning id`;
          if (!rows.length) throw new Error("NOT_FOUND");
        } else {
          const [r] =
            await tx`insert into admin_roles(name,description,permissions) values (${input.name},${input.description},${tx.json(permissions)}) returning id`;
          id = String(r?.id);
        }
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.role.save',${id})`;
        return { id };
      });
    },
  };
}

async function assertEditableUser(
  tx: postgres.TransactionSql,
  actor: string,
  id: string | undefined,
  enabled: boolean,
) {
  // 锁定目标账号并校验超级管理员及当前账号的保护规则。
  const [existing] = id
    ? await tx`select id,is_super_admin from admin_users where id=${id} for update`
    : [];
  if (id && !existing) throw new Error("NOT_FOUND");
  if (existing?.is_super_admin === 1 && id !== actor) throw new Error("SUPER_ADMIN_PROTECTED");
  if (existing?.is_super_admin === 1 && !enabled) throw new Error("SUPER_ADMIN_PROTECTED");
  if (id === actor && !enabled) throw new Error("SELF_DISABLED");
}

async function saveIdentity(
  tx: postgres.TransactionSql,
  id: string | undefined,
  account: string,
  disabledAt: Date | null,
  passwordHash?: string,
) {
  if (id) {
    await tx`update admin_users set account=${account},password_hash=coalesce(${passwordHash ?? null},password_hash),disabled_at=${disabledAt} where id=${id}`;
    return id;
  }
  if (!passwordHash) throw new Error("PASSWORD_REQUIRED");
  const [created] =
    await tx`insert into admin_users(account,password_hash,disabled_at) values (${account},${passwordHash},${disabledAt}) returning id`;
  return z.uuid().parse(created?.id);
}
