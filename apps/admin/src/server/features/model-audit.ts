import type postgres from "postgres";

/** 在模型配置事务中持久化管理员操作记录。 */
export function audit(tx: postgres.TransactionSql, actor: string, action: string, id: string) {
  return tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},${action},${id})`;
}
