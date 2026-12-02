import { Spinner } from "@heroui/react";
import { useDelayedFeedback } from "../features/navigation-motion/use-delayed-feedback";

/** 为后台页面显示轻量加载占位，维持内容布局。 */
/** 展示等待管理页面数据的加载反馈。 */
export function PageLoading({
  label = "正在加载",
  inline = false,
}: {
  label?: string;
  inline?: boolean;
}) {
  const visible = useDelayedFeedback();
  return (
    <div
      className={inline ? "page-loading page-loading--inline" : "page-loading"}
      role={visible ? "status" : undefined}
      aria-live={visible ? "polite" : "off"}
    >
      {visible && <Spinner size={inline ? "md" : "lg"} />}
      <span className="visually-hidden">{label}</span>
    </div>
  );
}

/** 为后台页面显示轻量加载占位，维持内容布局。 */
/** 为懒加载页面保留内容区布局。 */
export function PageSkeleton({ title }: { title?: string }) {
  const visible = useDelayedFeedback();
  return (
    <section className="page-skeleton" aria-busy="true">
      {title && <h2>{title}</h2>}
      <div className="page-skeleton-body">
        {visible && <Spinner />}
        <span className="visually-hidden">正在加载页面</span>
      </div>
    </section>
  );
}
