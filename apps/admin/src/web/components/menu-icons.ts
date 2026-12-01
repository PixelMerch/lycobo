import {
  IconActivity,
  IconCpu,
  IconCube,
  IconFolder,
  IconHome,
  IconKey,
  IconMenu2,
  IconPlugConnected,
  IconRoute,
  IconServerBolt,
  IconSettings,
  IconShieldLock,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react";

const icons: Record<string, TablerIcon> = {
  home: IconHome,
  users: IconUsers,
  shield: IconShieldLock,
  menu: IconMenu2,
  settings: IconSettings,
  activity: IconActivity,
  folder: IconFolder,
  cpu: IconCpu,
  server: IconServerBolt,
  key: IconKey,
  cube: IconCube,
  plug: IconPlugConnected,
  route: IconRoute,
};
/** 根据允许的菜单图标标识返回组件。 */
export function menuIcon(name: string) {
  return icons[name] ?? IconMenu2;
}
