import assert from "node:assert/strict";
import {
  BillingError,
  type CreditWalletProvider,
  recoverPromptCredits,
  settlePromptCredit,
} from "@lycoboai/billing";
import type { ImageRepository } from "@lycoboai/db";
import type postgres from "postgres";

/** 用隔离钱包验证 1700 购买积分、并发重放、原路退款和中断后对账。 */
export async function verifyPromptCredits(repo: ImageRepository, sql: postgres.Sql) {
  const owner = await repo.provision(crypto.randomUUID(), "prompt wallet fixture", 0);
  const authorization = {
    provider: "prompt-fixture",
    accountId: "account-fixture",
    approval: "approved",
  };
  await repo.saveBillingCustomer(owner, authorization.provider, {
    ...authorization,
    customerId: "prompt-customer",
  });
  let credits = 1700;
  let loseReceipt = false;
  const debits = new Map<string, string>();
  const refunds = new Set<string>();
  const provider: CreditWalletProvider = {
    id: authorization.provider,
    balance: async () => credits,
    debit: async ({ itemId, amount, accountId, purpose }) => {
      assert.equal(purpose, "prompt");
      assert.equal(accountId, authorization.accountId);
      assert.equal(amount, 1);
      const prior = debits.get(itemId);
      if (prior) return prior;
      if (!credits) throw new BillingError("INSUFFICIENT_CREDITS");
      const transaction = crypto.randomUUID();
      debits.set(itemId, transaction);
      credits--;
      if (loseReceipt) throw new BillingError("BILLING_UNAVAILABLE");
      return transaction;
    },
    reverse: async (account, transaction) => {
      assert.equal(account, authorization.accountId);
      if (!refunds.has(transaction)) credits++;
      refunds.add(transaction);
    },
  };
  const opt = repo.promptOptimization;
  const key = crypto.randomUUID();
  assert.equal((await opt.begin(owner, key, "hash")).status, "insufficient");
  const attempts = await Promise.all([
    opt.begin(owner, key, "hash", authorization),
    opt.begin(owner, key, "hash", authorization),
  ]);
  const charge = attempts.find((row) => row.status === "started")?.chargeId;
  assert.ok(charge);
  assert.equal(attempts.filter((row) => row.status === "running").length, 1);
  assert.equal(await settlePromptCredit(provider, repo.promptCharges, charge), true);
  assert.equal(credits, 1699);
  await opt.finish(owner, key, "rewritten");
  assert.equal((await opt.begin(owner, key, "hash")).result, "rewritten");
  await assert.rejects(opt.begin(owner, key, "different"), /IDEMPOTENCY_CONFLICT/);
  const failedKey = crypto.randomUUID();
  const failed = (await opt.begin(owner, failedKey, "second", authorization)).chargeId;
  assert.ok(failed);
  await settlePromptCredit(provider, repo.promptCharges, failed);
  assert.equal((await opt.finish(owner, failedKey, null)).chargeId, failed);
  await settlePromptCredit(provider, repo.promptCharges, failed);
  await settlePromptCredit(provider, repo.promptCharges, failed);
  assert.equal(credits, 1699);
  const thirdKey = crypto.randomUUID();
  const third = (await opt.begin(owner, thirdKey, "third", authorization)).chargeId;
  assert.ok(third);
  loseReceipt = true;
  await assert.rejects(
    settlePromptCredit(provider, repo.promptCharges, third),
    /BILLING_UNAVAILABLE/,
  );
  await sql`update prompt_optimizations set recover_at=now() where charge_id=${third}`;
  assert.equal(await recoverPromptCredits(provider, repo.promptCharges), 0);
  assert.equal(credits, 1699);
  assert.equal((await opt.finish(owner, thirdKey, "late")).status, "failed");
  assert.equal((await repo.wallet(owner)).balance, 0);
  const history = await repo.walletHistory(owner, 10);
  assert.deepEqual(history.data.map((entry) => entry.amount).sort(), [-1, -1, -1, 1, 1]);
  const local = await repo.provision(crypto.randomUUID(), "local wallet fixture", 1700);
  const localKey = crypto.randomUUID();
  const attempt = await opt.begin(local, localKey, "hash", authorization);
  assert.equal(attempt.status, "started");
  assert.equal(attempt.chargeId, undefined);
  assert.equal((await repo.wallet(local)).balance, 1699);
  await opt.finish(local, localKey, null);
  assert.equal((await repo.wallet(local)).balance, 1700);
}
