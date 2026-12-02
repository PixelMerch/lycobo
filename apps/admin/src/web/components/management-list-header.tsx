import type { ReactNode } from "react";

/** 组合管理列表标题、说明和可用操作。 */
export function ManagementListHeader({
  title,
  description,
  actions,
  controls,
}: {
  title: string;
  description: string;
  actions: ReactNode;
  controls?: ReactNode;
}) {
  return (
    <header className="system-list-header">
      <div>
        <h2>{title}</h2>
        <span className="access-count">{description}</span>
      </div>
      {controls && <div className="system-list-controls">{controls}</div>}
      <div className="system-list-tools">{actions}</div>
    </header>
  );
}
