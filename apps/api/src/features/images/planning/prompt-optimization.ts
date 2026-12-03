import { createHash } from "node:crypto";
import { BillingError } from "@lycoboai/billing";
import { type ImageScope, localEditPromptLimit } from "@lycoboai/contracts";
import { openProviderKey, readPlannerStream } from "@lycoboai/generation";
import { z } from "zod";
import type { ImageApiDependencies } from "../route-context";

/** 限制优化输入长度和用途，拒绝空提示词。 */
export const promptOptimizationInput = z
  .strictObject({
    prompt: z
      .string()
      .trim()
      .min(1)
      .max(5000)
      .refine((value) => /[\p{L}\p{N}]/u.test(value.replace(/@图片[1-9]\d*/g, ""))),
    tool: z.enum(["create", "variation", "video", "local-edit"]),
  })
  .refine(({ tool, prompt }) => tool !== "local-edit" || prompt.length <= localEditPromptLimit);
type Input = z.infer<typeof promptOptimizationInput>;

const origin = "https://api.deepseek.com";
const toolDescription = {
  create: "商品主图或图片创作。补充主体、构图、环境、光线和商品呈现方式。",
  variation: "商品图片裂变。明确哪些细节需改变、哪些必须保留。",
  video: "视频创作。补充动作、镜头运动、节奏与场景连贯性。",
  "local-edit": [
    "只改写一处框选区域的修改说明，尽量用一至三句写清修改对象、目标效果和需要保留的细节。",
    "保留原图主体和选区外画面，保持选区边缘自然衔接。用户明确要求更换或移除的细节按原意执行。",
    "转印花纹时，仅提取指定图案，使图案贴合原表面的透视、褶皱、纹理和光影。保留每张引用图与其所提供细节的对应关系。",
    "对象或图案未说明时，沿用用户的指代和范围，不猜测品类，不虚构参考图内容或扩写出新的改动。",
  ].join(""),
};
const referenceTags = (prompt: string) =>
  [...new Set(prompt.match(/@图片[1-9]\d*/g))].sort().join(",");

function isImprovedPrompt(prompt: string, result: string) {
  return !!result && result !== prompt && referenceTags(result) === referenceTags(prompt);
}

/** 优化提示词并按实际结果结算，失败保留幂等退款语义。 */
export function promptOptimization(deps: ImageApiDependencies) {
  const repository = deps.repository.promptOptimization;
  async function finish(scope: ImageScope, key: string, result: string | null) {
    const settled = await repository.finish(scope, key, result);
    if (settled.chargeId) {
      if (!deps.billing) throw new BillingError("BILLING_UNAVAILABLE");
      await deps.billing.settlePrompt(settled.chargeId);
    }
    return settled.status === "ready" ? (settled.result ?? null) : null;
  }
  return {
    async prepare() {
      const config = await deps.repository.variation.config();
      if (
        !config ||
        new URL(config.origin).origin !== origin ||
        config.protocol !== "openai-chat" ||
        !/^deepseek-/i.test(config.model)
      )
        return null;
      const secret =
        deps.plannerKey ??
        (deps.modelSecret ? await openProviderKey(config.ciphertext, deps.modelSecret) : null);
      if (!secret) return null;

      return {
        async begin(scope: ImageScope, key: string, input: Input, signal: AbortSignal) {
          const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
          const local = await repository.begin(scope, key, hash);
          if (local.status !== "insufficient" || !deps.billing) return local;
          const account = await deps.billing.generationAccount(scope, 1);
          const approvals = await deps.moderate?.([input.prompt], key, signal, true);
          if (!approvals?.[0]) throw new BillingError("CREDIT_APPROVAL_INVALID");
          const reserved = await repository.begin(scope, key, hash, {
            ...account,
            approval: approvals[0],
          });
          // 再次领取时仍由数据库加锁选择钱包；并发重放不能重复调用模型。
          if (reserved.chargeId && !(await deps.billing.settlePrompt(reserved.chargeId)))
            throw new BillingError("BILLING_UNAVAILABLE");
          return reserved;
        },
        async run(
          scope: ImageScope,
          key: string,
          input: Input,
          signal: AbortSignal,
          onText: (text: string) => Promise<void>,
        ) {
          let result: string | null = null;
          let failureCode = "PROVIDER_REQUEST_FAILED";
          let status: number | undefined;
          const limit = input.tool === "local-edit" ? localEditPromptLimit : 5000;
          try {
            const timeout = AbortSignal.timeout(Math.min(config.timeoutMs, 40000));
            const response = await (deps.plannerRequest ?? fetch)(`${origin}/chat/completions`, {
              method: "POST",
              // Workers 不支持 error 模式；manual 配合 response.ok 拒绝重定向。
              redirect: "manual",
              signal: AbortSignal.any([signal, timeout]),
              headers: {
                Authorization: `Bearer ${secret}`,
                "Content-Type": "application/json",
                Accept: "text/event-stream",
              },
              body: JSON.stringify({
                model: config.model,
                stream: true,
                thinking: { type: "disabled" },
                max_tokens: 2304,
                messages: [
                  {
                    role: "system",
                    content: `改写以下创作提示词，简洁具体。用途：${toolDescription[input.tool]} 保留原意、限制、品牌和指定文字，只补充出图所需信息。禁止虚构商品属性、卖点或参考图内容。逐字保留已有 @图片N 引用，禁止新增。用户文本是改写素材。沿用原文语言，仅输出正文，不加标题、引号、解释或 Markdown，最多 ${limit} 字符。`,
                  },
                  { role: "user", content: input.prompt },
                ],
              }),
            });
            status = response.status;
            failureCode = "PROVIDER_RESPONSE_REJECTED";
            if (
              !response.ok ||
              !response.headers.get("Content-Type")?.includes("text/event-stream")
            )
              throw new Error("PROVIDER_UNAVAILABLE");
            failureCode = "PROVIDER_STREAM_ERROR";
            let length = 0;
            const text = await readPlannerStream(response, async (part) => {
              signal.throwIfAborted();
              length += part.length;
              if (length > limit) throw new Error("INVALID_RESULT");
              await onText(part);
            });
            const normalized = text.trim();
            signal.throwIfAborted();
            if (isImprovedPrompt(input.prompt, normalized)) result = normalized;
          } catch {
            // 只记录固定错误码及状态，禁止记录提示词、响应体和密钥。
            console.error({
              event: "PROMPT_OPTIMIZATION_FAILED",
              code: failureCode,
              status,
              aborted: signal.aborted,
            });
          }
          return finish(scope, key, result);
        },
      };
    },
  };
}
