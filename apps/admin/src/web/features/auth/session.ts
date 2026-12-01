import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { managementRequest } from "../model-services/client";
export const sessionSchema = z.object({
  id: z.string(),
  account: z.string(),
  isSuperAdmin: z.boolean(),
  permissions: z.array(z.string()),
});
/** 查询并缓存当前管理员会话。 */
export function useAdminSession() {
  return useQuery({
    queryKey: ["admin-session"],
    queryFn: async () => sessionSchema.parse(await managementRequest("admin-auth/session")),
    retry: false,
    staleTime: 15000,
    refetchInterval: 60000,
  });
}
/** 返回当前会话的权限判定函数。 */
export function usePermission() {
  const { data } = useAdminSession();
  return (key: string) => data?.permissions.includes(key) ?? false;
}
