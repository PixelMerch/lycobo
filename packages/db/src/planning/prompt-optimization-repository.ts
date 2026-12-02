import type { ImageScope } from "@lycoboai/contracts";
import { z } from "zod";

const attempt = z.object({
  status: z.enum(["started", "running", "ready", "failed", "busy", "insufficient"]),
  result: z.string().nullish(),
  chargeId: z.uuid().optional(),
});

/** 在事务内按工作区余额优先领取请求，购买积分回退必须带服务端审批。 */
export function promptOptimizationRepository(
  run: (operation: "begin" | "finish", args: Record<string, string | null>) => Promise<unknown>,
) {
  return {
    async begin(
      scope: ImageScope,
      key: string,
      inputHash: string,
      authorization?: { provider: string; accountId: string; approval: string },
    ) {
      const { organizationId, userId } = scope;
      return attempt.parse(
        await run("begin", { organizationId, userId, key, inputHash, ...authorization }),
      );
    },
    async finish(scope: ImageScope, key: string, result: string | null) {
      const { organizationId, userId } = scope;
      return attempt.parse(await run("finish", { organizationId, userId, key, result }));
    },
  };
}
