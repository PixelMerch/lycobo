import { expect, it, vi } from "vitest";
import { promptOptimization } from "../apps/api/src/features/images/planning/prompt-optimization";

it.each([302, 403])(
  "refunds provider rejection %s once without logging private data",
  async (status) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const finish = vi.fn(async () => ({ status: "failed" }));
    const request = vi.fn(
      async (_input, _init) => new Response("private-provider-response", { status }),
    );
    const optimizer = promptOptimization({
      repository: {
        promptOptimization: { finish },
        variation: {
          config: async () => ({
            origin: "https://api.deepseek.com/",
            protocol: "openai-chat",
            model: "deepseek-flash",
            timeoutMs: 1000,
          }),
        },
      },
      plannerKey: "private-fixture-key",
      plannerRequest: request,
    });
    const service = await optimizer.prepare();
    const scope = { userId: crypto.randomUUID(), organizationId: crypto.randomUUID() };
    const key = crypto.randomUUID();
    const result = await service.run(
      scope,
      key,
      { tool: "create", prompt: "private-user-prompt" },
      new AbortController().signal,
      async () => undefined,
    );
    expect(result).toBeNull();
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][1].redirect).toBe("manual");
    expect(finish).toHaveBeenCalledExactlyOnceWith(scope, key, null);
    expect(log).toHaveBeenCalledExactlyOnceWith({
      event: "PROMPT_OPTIMIZATION_FAILED",
      code: "PROVIDER_RESPONSE_REJECTED",
      status,
      aborted: false,
    });
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/private-/);
  },
);

it("falls back to one purchased credit before running a variation rewrite", async () => {
  const begin = vi
    .fn()
    .mockResolvedValueOnce({ status: "insufficient" })
    .mockResolvedValueOnce({ status: "started", chargeId: "charge" });
  const billing = {
    generationAccount: vi.fn(async () => ({ provider: "fixture", accountId: "buyer" })),
    settlePrompt: vi.fn(async () => true),
  };
  const moderate = vi.fn(async () => ["allowed"]);
  const service = await promptOptimization({
    repository: {
      promptOptimization: { begin },
      variation: {
        config: async () => ({
          origin: "https://api.deepseek.com",
          protocol: "openai-chat",
          model: "deepseek-flash",
        }),
      },
    },
    plannerKey: "fixture",
    billing,
    moderate,
  }).prepare();
  const input = { prompt: "fixture", tool: "variation" };
  const scope = { userId: crypto.randomUUID(), organizationId: crypto.randomUUID() };
  const signal = new AbortController().signal;
  await service.begin(scope, "key", input, signal);
  expect(billing.generationAccount).toHaveBeenCalledWith(scope, 1);
  expect(moderate).toHaveBeenCalledWith(["fixture"], "key", signal, true);
  expect(begin.mock.calls[1]).toEqual([
    ...begin.mock.calls[0],
    { provider: "fixture", accountId: "buyer", approval: "allowed" },
  ]);
  expect(billing.settlePrompt).toHaveBeenCalledExactlyOnceWith("charge");
  begin.mockResolvedValue({ status: "insufficient" });
  billing.generationAccount.mockRejectedValueOnce(new Error("INSUFFICIENT_CREDITS"));
  await expect(service.begin(scope, "other", input, signal)).rejects.toThrow(
    "INSUFFICIENT_CREDITS",
  );
  expect(billing.settlePrompt).toHaveBeenCalledTimes(1);
});
