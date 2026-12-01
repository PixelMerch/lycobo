import { Avatar, Button, FieldError, Form, Input, Label, Modal, TextField } from "@heroui/react";
import { IconEye, IconEyeOff, IconLock, IconX } from "@tabler/icons-react";
import { type ReactNode, useEffect, useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import { ManagementError, managementRequest } from "../model-services/client";
import {
  createLockVerifier,
  type LockVerifier,
  parseLockVerifier,
  verifyLockPassword,
} from "./crypto";
import "./screen-lock.css";
/** 通知后台当前标签页开启锁屏设置。 */
export const requestScreenLock = () => window.dispatchEvent(new Event("admin-request-lock"));
/** 判断当前标签页是否处于临时锁屏状态。 */
export const isScreenLocked = () => document.documentElement.dataset.screenLocked === "true";
function read(key: string) {
  try {
    return parseLockVerifier(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
function LockClock({ large = false }: { large?: boolean }) {
  const now = useClock();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return (
    <div className={`lock-clock ${large ? "is-large" : ""}`}>
      <time dateTime={now.toISOString()}>
        <span>{hours}</span>
        <span>{minutes}</span>
      </time>
      <p>
        {new Intl.DateTimeFormat("zh-CN", {
          year: "numeric",
          month: "long",
          day: "numeric",
          weekday: "long",
        }).format(now)}
      </p>
    </div>
  );
}
function LockSetupModal({
  account,
  isOpen,
  pending,
  visible,
  error,
  onOpenChange,
  onToggleVisible,
  onSubmit,
}: {
  account: string;
  isOpen: boolean;
  pending: boolean;
  visible: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onToggleVisible: () => void;
  onSubmit: (password: string) => Promise<void>;
}) {
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="lock-setup">
            <Form
              onSubmit={(event) => {
                event.preventDefault();
                const password = String(
                  new FormData(event.currentTarget).get("lockPassword") ?? "",
                );
                void onSubmit(password);
              }}
            >
              <Modal.Header>
                <Modal.Heading>锁定屏幕</Modal.Heading>
                <Button
                  isIconOnly
                  variant="ghost"
                  slot="close"
                  aria-label="关闭锁屏设置"
                  isDisabled={pending}
                >
                  <UiIcon icon={IconX} size={18} />
                </Button>
              </Modal.Header>
              <Modal.Body>
                <Avatar>
                  <Avatar.Fallback>{account.slice(0, 1)}</Avatar.Fallback>
                </Avatar>
                <strong>{account}</strong>
                <p>设置临时锁屏密码，仅用于遮挡当前标签页；离开公用设备请退出登录。</p>
                <TextField
                  name="lockPassword"
                  type={visible ? "text" : "password"}
                  isRequired
                  minLength={6}
                >
                  <Label>临时锁屏密码</Label>
                  <div className="lock-password">
                    <Input
                      autoComplete="new-password"
                      placeholder="至少 6 个字符"
                      maxLength={128}
                    />
                    <Button
                      isIconOnly
                      variant="ghost"
                      aria-label={visible ? "隐藏锁屏密码" : "显示锁屏密码"}
                      onPress={onToggleVisible}
                    >
                      <UiIcon icon={visible ? IconEyeOff : IconEye} size={18} />
                    </Button>
                  </div>
                  <FieldError>请输入至少 6 个字符的临时密码</FieldError>
                </TextField>
                {error && (
                  <p role="alert" className="lock-error">
                    {error}
                  </p>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button type="submit" variant="primary" isPending={pending}>
                  锁定
                </Button>
              </Modal.Footer>
            </Form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

function LockUnlockPanel({
  account,
  visible,
  pending,
  cooldown,
  error,
  onToggleVisible,
  onUnlock,
  onLeave,
}: {
  account: string;
  visible: boolean;
  pending: boolean;
  cooldown: boolean;
  error: string;
  onToggleVisible: () => void;
  onUnlock: (password: string) => Promise<void>;
  onLeave: () => void;
}) {
  return (
    <section className="lock-unlock">
      <Avatar>
        <Avatar.Fallback>{account.slice(0, 1)}</Avatar.Fallback>
      </Avatar>
      <h1>{account}</h1>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          const password = String(new FormData(event.currentTarget).get("unlockPassword") ?? "");
          void onUnlock(password);
        }}
      >
        <TextField name="unlockPassword" type={visible ? "text" : "password"} isRequired>
          <Label>锁屏密码</Label>
          <div className="lock-password">
            <Input autoFocus autoComplete="off" placeholder="请输入临时锁屏密码" maxLength={128} />
            <Button
              isIconOnly
              variant="ghost"
              aria-label={visible ? "隐藏锁屏密码" : "显示锁屏密码"}
              onPress={onToggleVisible}
            >
              <UiIcon icon={visible ? IconEyeOff : IconEye} size={18} />
            </Button>
          </div>
          <FieldError>请输入锁屏密码</FieldError>
        </TextField>
        {error && (
          <p role="alert" className="lock-error">
            {error}
          </p>
        )}
        {cooldown && <p role="status">请等待 5 秒后再试</p>}
        <Button type="submit" variant="primary" isPending={pending} isDisabled={cooldown}>
          进入系统
        </Button>
        <Button variant="ghost" isDisabled={pending} onPress={onLeave}>
          退出并返回登录
        </Button>
      </Form>
      <LockClock />
    </section>
  );
}

function useScreenLockController(storageKey: string) {
  const [locked, setLocked] = useState<LockVerifier | null>(() => read(storageKey));
  const [setup, setSetup] = useState(false);
  const [unlock, setUnlock] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [failures, setFailures] = useState(0);
  const [cooldown, setCooldown] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.screenLocked = String(!!locked);
    return () => {
      delete document.documentElement.dataset.screenLocked;
    };
  }, [locked]);

  useEffect(() => {
    const show = () => {
      if (locked) return;
      setError("");
      setVisible(false);
      setSetup(true);
    };
    window.addEventListener("admin-request-lock", show);
    return () => window.removeEventListener("admin-request-lock", show);
  }, [locked]);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), 5000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function leave() {
    setPending(true);
    try {
      await managementRequest("admin-auth/logout", {});
      sessionStorage.removeItem(storageKey);
      window.location.replace("/login");
    } catch (failure) {
      if (failure instanceof ManagementError && failure.status === 401) {
        sessionStorage.removeItem(storageKey);
        window.location.replace("/login");
        return;
      }
      setError("退出失败，请重试");
      setPending(false);
    }
  }

  async function lockWithPassword(password: string) {
    setPending(true);
    setError("");
    try {
      const verifier = await createLockVerifier(password);
      sessionStorage.setItem(storageKey, JSON.stringify(verifier));
      setLocked(verifier);
      setSetup(false);
      setUnlock(false);
      setVisible(false);
    } catch {
      setError("无法保存锁屏状态，请确认浏览器允许本地存储后重试。");
    } finally {
      setPending(false);
    }
  }

  async function verifyUnlock(password: string) {
    if (!locked || cooldown || pending) return;
    setPending(true);
    setError("");
    try {
      const matched = await verifyLockPassword(password, locked);
      if (matched) {
        sessionStorage.removeItem(storageKey);
        setLocked(null);
        setUnlock(false);
        setFailures(0);
        setVisible(false);
        return;
      }
      const nextFailures = failures + 1;
      setError("锁屏密码不正确，请重试");
      setFailures(nextFailures);
      if (nextFailures % 3 === 0) setCooldown(true);
    } catch {
      setError("无法验证锁屏密码，请重试或退出登录。");
    } finally {
      setPending(false);
    }
  }

  return {
    locked,
    setup,
    setSetup,
    unlock,
    setUnlock,
    visible,
    setVisible,
    pending,
    error,
    setError,
    cooldown,
    leave,
    lockWithPassword,
    verifyUnlock,
  };
}

/** 管理当前标签页的临时锁屏与恢复。 */
export function ScreenLockBoundary({
  account,
  accountId,
  children,
}: {
  account: string;
  accountId: string;
  children: ReactNode;
}) {
  const state = useScreenLockController(`lycobo-admin:screen-lock:${accountId}`);
  return (
    <>
      <div hidden={!!state.locked}>{children}</div>
      <LockSetupModal
        account={account}
        isOpen={state.setup}
        pending={state.pending}
        visible={state.visible}
        error={state.error}
        onOpenChange={(open) => {
          if (!state.pending) state.setSetup(open);
        }}
        onToggleVisible={() => state.setVisible((value) => !value)}
        onSubmit={state.lockWithPassword}
      />
      {state.locked && (
        <main className="screen-lock" aria-label="屏幕已锁定">
          <Button
            variant="ghost"
            className="lock-reveal"
            onPress={() => {
              state.setUnlock(!state.unlock);
              state.setError("");
            }}
          >
            <UiIcon icon={IconLock} size={20} />
            {state.unlock ? "返回时钟" : "点击解锁"}
          </Button>
          {state.unlock ? (
            <LockUnlockPanel
              account={account}
              visible={state.visible}
              pending={state.pending}
              cooldown={state.cooldown}
              error={state.error}
              onToggleVisible={() => state.setVisible((value) => !value)}
              onUnlock={state.verifyUnlock}
              onLeave={() => void state.leave()}
            />
          ) : (
            <LockClock large />
          )}
        </main>
      )}
    </>
  );
}
