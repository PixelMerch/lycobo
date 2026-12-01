import { Button, Modal } from "@heroui/react";
import { lazy, Suspense, useEffect } from "react";
import { PageLoading } from "./components/page-loading";
import { useAdminSession } from "./features/auth/session";
import { ManagementError } from "./features/model-services/client";

const AdminWorkspace = lazy(() => import("./components/admin-workspace"));
const LoginPage = lazy(() => import("./features/auth/login-page"));

function AuthenticatedWorkspace() {
  const session = useAdminSession();
  useEffect(() => {
    if (session.error instanceof ManagementError && session.error.status === 401)
      window.location.replace("/login");
  }, [session.error]);
  if (session.isPending) return <PageLoading label="正在验证登录" />;
  if (session.error)
    return (
      <Modal.Backdrop isOpen>
        <Modal.Container>
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>无法进入后台</Modal.Heading>
            </Modal.Header>
            <Modal.Body>请登录有效的管理员账号。</Modal.Body>
            <Modal.Footer>
              <Button onPress={() => window.location.assign("/login")}>返回登录</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    );
  return <AdminWorkspace />;
}
/** 校验后台会话并切换登录或工作区。 */
export function App() {
  const isLogin = window.location.pathname.replace(/\/$/, "") === "/login";
  return (
    <Suspense fallback={<PageLoading label="正在加载页面" />}>
      {isLogin ? <LoginPage /> : <AuthenticatedWorkspace />}
    </Suspense>
  );
}
