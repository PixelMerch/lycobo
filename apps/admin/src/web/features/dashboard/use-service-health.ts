import { useQuery } from "@tanstack/react-query";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function fetchServiceHealth(signal: AbortSignal) {
  const response = await fetch("/api/health", {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("服务暂时无法连接");
  const body: unknown = await response.json();
  if (
    !isRecord(body) ||
    body.code !== 0 ||
    !isRecord(body.data) ||
    body.data.status !== "ok" ||
    body.data.service !== "lycobo-admin-api" ||
    (body.data.runtime !== "node" && body.data.runtime !== "workers")
  ) {
    throw new Error("服务状态响应异常");
  }
  return { status: "ok" as const };
}

/** 查询后台服务存活状态。 */
export function useServiceHealth() {
  return useQuery({
    queryKey: ["admin", "service-health"],
    queryFn: ({ signal }) => fetchServiceHealth(signal),
    staleTime: 60_000,
    retry: false,
  });
}

export type ServiceHealthQuery = ReturnType<typeof useServiceHealth>;
