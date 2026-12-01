import { z } from "zod";

const managementErrors: Record<string, string> = {
  MODEL_LOGO_SOURCE_INVALID: "请选择已上传的 Logo",
  INVALID_MODEL_LOGO: "Logo 需要是 2MB 以内的 PNG、JPEG 或 WebP 静态图片，像素不超过 4096×4096",
  IMAGE_PROCESSOR_UNAVAILABLE: "Logo 转码暂时不可用",
  MODEL_LOGO_STORAGE_UNAVAILABLE: "Logo 上传失败，请稍后重试",
  KEY_REQUIRED: "新增时请填写 API Key",
  PROVIDER_REQUIRED: "请选择有效的中转站",
  KEY_PROVIDER_MISMATCH: "密钥必须属于选中的中转站，已创建的密钥不能移动到其他站点",
  MODEL_ORDER_INVALID: "排序中包含不存在的模型，请刷新列表后重试",
  MODEL_CODE_IMMUTABLE: "内部关联标识不能修改，请编辑调用模型",
  MODEL_IN_USE: "该模型已被渠道使用，不能修改分类",
  MODEL_OR_PROVIDER_REQUIRED: "请选择有效的模型和中转站",
  CHANNEL_IN_USE: "渠道已被默认配置引用，不能改为其他模型",
  CHANNEL_MODEL_MISMATCH: "默认渠道的模型和分类必须与功能匹配",
  CHANNEL_DISABLED: "默认渠道需要启用模型、中转站、密钥及渠道",
  DEFAULT_KEY_PROTECTED: "默认密钥不能单独删除，可在中转站中替换或停用",
  CONFIG_IN_USE: "该配置已被引用，请先解除关联",
  NOT_FOUND: "配置不存在或已被删除",
  MENU_DUPLICATE_PERMISSION: "该按钮权限在当前页面下已经存在",
  MENU_NOT_FOUND: "菜单记录不存在",
  MENU_PROTECTED: "系统管理和菜单管理入口受保护，不能隐藏、移动或删除",
  MENU_PARENT_MISSING: "上级菜单不存在",
  MENU_CYCLE: "上级菜单不能是当前菜单或其后代",
  MENU_TOO_DEEP: "菜单最多支持五级目录",
  MENU_BUTTON_INVALID: "请选择所属页面已实现的按钮权限",
  MENU_PARENT_INVALID: "页面或目录只能放在目录下",
  MENU_DIRECTORY_INVALID: "目录不能绑定页面或操作权限",
  MENU_TARGET_INVALID: "请选择已实现的页面",
  MENU_DUPLICATE_TARGET: "该页面已有菜单入口",
  MENU_DUPLICATE_TITLE: "同级菜单名称不能重复",
  MENU_CHILDREN_INVALID: "请先调整下级菜单或按钮",
  MENU_HAS_CHILDREN: "请先删除下级菜单或按钮",
};

/** 将后台业务错误映射为客户端可显示的中文提示。 */
export function managementError(error: Error): { message: string; status: 400 | 409 | 503 } {
  const message =
    managementErrors[error.message] ??
    "操作未完成，请检查记录是否重复、角色是否在用或管理员是否受保护";
  if (["MODEL_LOGO_STORAGE_UNAVAILABLE", "IMAGE_PROCESSOR_UNAVAILABLE"].includes(error.message))
    return { message, status: 503 };
  if (error instanceof z.ZodError) return { message: "请检查输入内容", status: 400 };
  if (["INVALID_MODEL_LOGO", "MODEL_LOGO_SOURCE_INVALID"].includes(error.message))
    return { message, status: 400 };
  return { message, status: 409 };
}
