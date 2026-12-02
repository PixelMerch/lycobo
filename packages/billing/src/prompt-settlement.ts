import { BillingError, type CreditWalletProvider } from "./provider";

type PromptCharges = {
  get(
    id: string,
    provider: string,
  ): Promise<{
    account: string;
    approval: string;
    transaction: string | null;
    status: "running" | "ready" | "failed";
    closed: boolean;
  }>;
  paid(id: string, transaction: string): Promise<void>;
  declined(id: string): Promise<void>;
  reversed(id: string, transaction: string): Promise<void>;
  expire(provider: string): Promise<{ id: string }[]>;
};

/** 以服务端扣费编号核对同一笔 1 分交易；失败只向原购买钱包冲正。 */
export async function settlePromptCredit(
  provider: CreditWalletProvider,
  charges: PromptCharges,
  id: string,
) {
  const work = await charges.get(id, provider.id);
  if (work.closed || work.status === "ready") return false;
  let transaction = work.transaction;
  if (!transaction) {
    try {
      transaction = await provider.debit({
        itemId: id,
        purpose: "prompt",
        accountId: work.account,
        approval: work.approval,
        amount: 1,
      });
    } catch (error) {
      if (error instanceof BillingError && error.code !== "BILLING_UNAVAILABLE")
        await charges.declined(id);
      throw error;
    }
    await charges.paid(id, transaction);
  }
  const current = await charges.get(id, provider.id);
  if (current.status === "failed" && !current.closed) {
    await provider.reverse(work.account, transaction);
    await charges.reversed(id, transaction);
  }
  return current.status === "running" && !current.closed;
}

/** 定时认领超时的购买积分请求，用原幂等键对账，已中断的模型请求无需重发。 */
export async function recoverPromptCredits(provider: CreditWalletProvider, charges: PromptCharges) {
  const expired = await charges.expire(provider.id);
  const results = await Promise.allSettled(
    expired.map(({ id }) => settlePromptCredit(provider, charges, id)),
  );
  return results.filter((result) => result.status === "rejected").length;
}
