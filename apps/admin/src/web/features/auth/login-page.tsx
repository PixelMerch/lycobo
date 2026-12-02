import { Button, FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { IconArrowRight, IconEye, IconEyeOff, IconLayersIntersect } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminBrand } from "../../components/admin-navigation";
import { ThemeToggle } from "../../components/theme-toggle";
import { UiIcon } from "../../components/ui-icon";
import { managementRequest } from "../model-services/client";
import "./login.css";

/** 处理独立管理员账号登录。 */
export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const login = useMutation({
    mutationFn: (body: { account: string; password: string }) =>
      managementRequest("admin-auth/login", body),
    onSuccess: async () => {
      const session = await managementRequest("admin-auth/session");
      const permissions =
        typeof session === "object" &&
        session !== null &&
        "permissions" in session &&
        Array.isArray(session.permissions)
          ? session.permissions
          : [];
      const first = ["model-services", "users", "permissions", "overview"].find((p) =>
        permissions.includes(p),
      );
      window.location.href = `/#${first ?? "overview"}`;
    },
  });
  return (
    <div className="login-page">
      <aside className="login-brand-panel" aria-label="lycobo 管理后台">
        <AdminBrand />
        <div className="login-brand-content">
          <div className="login-art" aria-hidden="true">
            <span className="login-art-orbit orbit-one" />
            <span className="login-art-orbit orbit-two" />
            <span className="login-art-core">
              <UiIcon icon={IconLayersIntersect} size={28} />
            </span>
            <span className="login-art-dot dot-one" />
            <span className="login-art-dot dot-two" />
          </div>
        </div>
      </aside>
      <div className="login-main">
        <div className="login-topbar">
          <ThemeToggle />
        </div>
        <main className="login-form-area">
          <div className="login-mobile-brand">
            <AdminBrand />
          </div>
          <div className="login-heading">
            <h1>登录管理后台</h1>
          </div>
          <Form
            className="login-form"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              login.mutate({
                account: String(data.get("account") ?? ""),
                password: String(data.get("password") ?? ""),
              });
            }}
          >
            <TextField
              name="account"
              isRequired
              validate={(value) => (value.trim() ? null : "请输入管理员账号")}
            >
              <Label>管理员账号</Label>
              <Input autoComplete="username" placeholder="请输入管理员账号" maxLength={128} />
              <FieldError>
                {({ validationDetails }) =>
                  validationDetails.valueMissing ? "请输入管理员账号" : "请输入有效的管理员账号"
                }
              </FieldError>
            </TextField>
            <TextField name="password" type={showPassword ? "text" : "password"} isRequired>
              <Label>密码</Label>
              <div className="password-field">
                <Input autoComplete="current-password" placeholder="请输入密码" maxLength={256} />
                <Button
                  isIconOnly
                  type="button"
                  variant="ghost"
                  className="password-visibility"
                  aria-label={showPassword ? "隐藏密码" : "显示密码"}
                  aria-pressed={showPassword}
                  onPress={() => setShowPassword((value) => !value)}
                >
                  <UiIcon icon={showPassword ? IconEyeOff : IconEye} />
                </Button>
              </div>
              <FieldError>请输入密码</FieldError>
            </TextField>
            <Button
              type="submit"
              variant="primary"
              className="login-submit"
              isPending={login.isPending}
              isDisabled={login.isPending}
            >
              登录
              <UiIcon icon={IconArrowRight} />
            </Button>
          </Form>
        </main>
      </div>
    </div>
  );
}
