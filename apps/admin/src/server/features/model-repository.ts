import type postgres from "postgres";
import { z } from "zod";
import { audit } from "./model-audit";
import { catalogWrites } from "./model-catalog-writes";
import { channelWrites } from "./model-channel-writes";
import { catalogOrderSchema } from "./model-schemas.js";

/** 组装模型配置读取、写入和审计仓储。 */
export function modelConfiguration(sql: postgres.Sql) {
  return {
    async list(keyPreview?: (ciphertext: string) => Promise<string | null>) {
      const [providers, keys, catalog, channels, routes] = await Promise.all([
        sql`select p.id,p.name,p.origin,p.website_url,p.adapter,p.enabled=1 as enabled,true as key_configured,p.updated_at,c.ciphertext from model_providers p join model_credentials c on c.id=p.credential_id order by p.created_at desc,p.id desc`,
        sql`select k.id,k.provider_id,k.name,k.enabled=1 as enabled,k.credential_id=p.credential_id as is_default,k.updated_at from model_provider_keys k join model_providers p on p.id=k.provider_id order by k.created_at,k.id`,
        sql`select id,code,name,description,capability_summary,sort_order,category,provider_id,logo_url,coalesce(upstream_model,code) as upstream_model,enabled=1 as enabled from model_catalog order by sort_order,created_at,code`,
        sql`select id,provider_id,key_id,name,model,settings,enabled=1 as enabled from model_channels order by created_at,id`,
        sql`select tool,model,channel_id from model_routes order by tool,model`,
      ]);
      const maskedProviders = await Promise.all(
        providers.map(async ({ ciphertext, ...provider }) => ({
          ...provider,
          key_preview: keyPreview ? await keyPreview(z.string().parse(ciphertext)) : null,
        })),
      );
      return { providers: maskedProviders, keys, catalog, channels, routes };
    },
    async saveProvider(
      actor: string,
      existingId: string | undefined,
      input: ProviderInput,
      ciphertext?: string,
    ) {
      return sql.begin(async (tx) => {
        const id = await persistProvider(tx, existingId, input, ciphertext);
        await audit(tx, actor, "provider.save", id);
        return { id };
      });
    },
    async reorderCatalog(actor: string, value: unknown) {
      const { ids } = catalogOrderSchema.parse(value);
      return sql.begin(async (tx) => {
        const current =
          await tx`select id from model_catalog order by sort_order,created_at,code for update`;
        const requested = new Set(ids);
        if (ids.some((id) => !current.some((row) => row.id === id)))
          throw new Error("MODEL_ORDER_INVALID");
        // 筛选后的排序只更换可见位置，其他分类保留原位置。
        let next = 0;
        const order = current.map((row) => {
          if (!requested.has(String(row.id))) return String(row.id);
          const id = ids[next++];
          if (!id) throw new Error("MODEL_ORDER_INVALID");
          return id;
        });
        for (const [index, id] of order.entries()) {
          await tx`update model_catalog set sort_order=${(index + 1) * 10} where id=${id}`;
        }
        await audit(tx, actor, "catalog.reorder", ids[0] ?? "");
        return { saved: true };
      });
    },
    ...catalogWrites(sql),
    ...channelWrites(sql),
    async provider(id: string) {
      const [row] =
        await sql`select p.origin,c.ciphertext from model_providers p join model_credentials c on c.id=p.credential_id where p.id=${id}`;
      return row ? { origin: String(row.origin), ciphertext: String(row.ciphertext) } : null;
    },
  };
}

async function saveCredential(tx: postgres.TransactionSql, current: unknown, ciphertext?: string) {
  if (!ciphertext) return typeof current === "string" ? current : undefined;
  const [row] =
    await tx`insert into model_credentials(ciphertext) values (${ciphertext}) returning id`;
  return z.uuid().parse(row?.id);
}

type ProviderInput = {
  name: string;
  origin: string;
  websiteUrl?: string | null | undefined;
  adapter: string;
  enabled: boolean;
};

async function updateProvider(
  tx: postgres.TransactionSql,
  id: string,
  input: ProviderInput,
  credentialId: string,
  previous: unknown,
) {
  await tx`update model_providers set name=${input.name},origin=${input.origin},website_url=${input.websiteUrl === undefined ? tx`website_url` : input.websiteUrl},adapter=${input.adapter},enabled=${Number(input.enabled)},credential_id=${credentialId},updated_at=now() where id=${id}`;
  if (typeof previous === "string")
    await tx`update model_provider_keys set credential_id=${credentialId},enabled=1,updated_at=now() where provider_id=${id} and credential_id=${previous}`;
  return id;
}

async function createProvider(
  tx: postgres.TransactionSql,
  input: ProviderInput,
  credentialId: string,
) {
  const [row] =
    await tx`insert into model_providers(name,origin,website_url,adapter,credential_id,enabled) values (${input.name},${input.origin},${input.websiteUrl ?? null},${input.adapter},${credentialId},${Number(input.enabled)}) returning id`;
  const id = z.uuid().parse(row?.id);
  await tx`insert into model_provider_keys(provider_id,credential_id,name,enabled) values (${id},${credentialId},'默认密钥',1)`;
  return id;
}

async function persistProvider(
  tx: postgres.TransactionSql,
  id: string | undefined,
  input: ProviderInput,
  ciphertext?: string,
) {
  const [old] = id
    ? await tx`select credential_id from model_providers where id=${id} for update`
    : [];
  if (id && !old) throw new Error("NOT_FOUND");
  const credentialId = await saveCredential(tx, old?.credential_id, ciphertext);
  if (!credentialId) throw new Error("KEY_REQUIRED");
  return id
    ? await updateProvider(tx, id, input, credentialId, ciphertext ? old?.credential_id : undefined)
    : await createProvider(tx, input, credentialId);
}
