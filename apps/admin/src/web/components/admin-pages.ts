import {
  IconBuilding,
  IconCpu,
  IconCube,
  IconHome,
  IconMenu2,
  IconPlugConnected,
  IconRoute,
  IconServerBolt,
  IconSettings,
  IconShieldLock,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react";

export type AdminLocationID =
  | "overview"
  | "users"
  | "menus"
  | "permissions"
  | "model-services"
  | "model-catalog"
  | "model-channels"
  | "model-routes";

export type AdminPageID = AdminLocationID;

export type AdminLocation = {
  id: AdminLocationID;
  /** 面包屑、标签和搜索结果共用的页面标题。 */
  label: string;
  /** 显示在页面之前的面包屑分组标题。 */
  section: string;
  icon: TablerIcon;
  sectionIcon: TablerIcon;
  permission: string;
  /** 固定首页标签，方便快速返回。 */
  pinned?: boolean;
};

const overview: AdminLocation = {
  id: "overview",
  label: "管理首页",
  section: "管理工作台",
  icon: IconHome,
  sectionIcon: IconHome,
  permission: "overview",
  pinned: true,
};

const users: AdminLocation = {
  id: "users",
  label: "用户管理",
  section: "系统管理",
  icon: IconUsers,
  sectionIcon: IconBuilding,
  permission: "users",
};

const permissions: AdminLocation = {
  id: "permissions",
  label: "角色管理",
  section: "系统管理",
  icon: IconShieldLock,
  sectionIcon: IconSettings,
  permission: "permissions",
};

const modelServices: AdminLocation = {
  id: "model-services",
  label: "中转站",
  section: "模型服务",
  icon: IconServerBolt,
  sectionIcon: IconCpu,
  permission: "model-services",
};

/** 管理标签的页面目录，服务状态继续作为概览页的锚点。 */
export const adminPages: AdminLocation[] = [
  overview,
  {
    id: "menus",
    label: "菜单管理",
    section: "系统管理",
    icon: IconMenu2,
    sectionIcon: IconSettings,
    permission: "menus",
  },
  users,
  permissions,
  modelServices,
  {
    id: "model-catalog",
    label: "模型目录",
    section: "模型服务",
    icon: IconCube,
    sectionIcon: IconCpu,
    permission: "model-services",
  },
  {
    id: "model-channels",
    label: "模型渠道",
    section: "模型服务",
    icon: IconPlugConnected,
    sectionIcon: IconCpu,
    permission: "model-services",
  },
  {
    id: "model-routes",
    label: "默认渠道",
    section: "模型服务",
    icon: IconRoute,
    sectionIcon: IconCpu,
    permission: "model-services",
  },
];

/** 校验管理页面 ID。 */
export function isAdminPageID(value: unknown): value is AdminPageID {
  return adminPages.some((page) => page.id === value);
}

/** 查询指定页面的展示和权限配置。 */
export function adminPage(id: AdminPageID): AdminLocation {
  return adminPages.find((location) => location.id === id) ?? overview;
}

/** 将位置锚点解析为管理页面。 */
export function adminLocation(hash: string): AdminLocation {
  const id = hash === "#model-keys" ? "model-services" : hash.replace(/^#/, "");
  return adminPages.find((location) => location.id === id) ?? overview;
}
