import type postgres from "postgres";
import { z } from "zod";

const chargeRow = z.object({
  id: z.uuid(),
  account: z.string(),
  approval: z.string(),
  transaction: z.string().nullable(),
  status: z.enum(["running", "failed", "ready"]),
  closed: z.boolean(),
});

/** 在确认渠道交易后记录购买积分流水，并通知账户本人刷新。 */
async function recordMovement(tx: postgres.TransactionSql, id: string, kind: "consume" | "refund") {
  await tx`insert into billing_credit_entries(provider,organization_id,user_id,kind,amount,prompt_charge_id)
    select charge_provider,organization_id,user_id,${kind},${kind === "consume" ? -1 : 1},charge_id
    from prompt_optimizations where charge_id=${id} on conflict (prompt_charge_id,kind) do nothing`;
  await tx`insert into realtime_outbox(channel,user_id,event)
    select organization_id::text,user_id,jsonb_build_object('id',gen_random_uuid(),'kind','wallet')
    from prompt_optimizations where charge_id=${id}`;
}

/** 按服务端分配的扣费编号核对原交易，恢复任务只处理过期或未完成的账务。 */
export function promptCharges(sql: postgres.Sql) {
  return {
    async get(id: string, provider: string) {
      const [row] =
        await sql`select charge_id as id,charge_account as account,charge_approval as approval,
        charge_transaction as transaction,status,charge_closed_at is not null as closed
        from prompt_optimizations where charge_id=${id} and charge_provider=${provider}`;
      return chargeRow.parse(row);
    },
    async paid(id: string, transaction: string) {
      await sql.begin(async (tx) => {
        const [updated] = await tx`update prompt_optimizations set charge_transaction=${transaction}
          where charge_id=${id} and charge_transaction is null and charge_closed_at is null returning charge_id`;
        if (updated) await recordMovement(tx, id, "consume");
      });
    },
    async declined(id: string) {
      await sql`update prompt_optimizations set status='failed',charge_closed_at=now(),recover_at=null
        where charge_id=${id} and charge_transaction is null and charge_closed_at is null`;
    },
    async reversed(id: string, transaction: string) {
      await sql.begin(async (tx) => {
        const [updated] =
          await tx`update prompt_optimizations set charge_closed_at=now(),recover_at=null
          where charge_id=${id} and status='failed' and charge_transaction=${transaction}
          and charge_closed_at is null returning charge_id`;
        if (updated) await recordMovement(tx, id, "refund");
      });
    },
    async expire(provider: string) {
      const rows = await sql`with due as (select charge_id from prompt_optimizations
        where charge_provider=${provider} and recover_at<=now() order by recover_at limit 8 for update skip locked)
        update prompt_optimizations p set status='failed',recover_at=now()+interval '1 minute'
        from due where p.charge_id=due.charge_id returning p.charge_id as id`;
      return z.array(z.object({ id: z.uuid() })).parse(rows);
    },
  };
}
