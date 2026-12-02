import { useSyncExternalStore } from "react";
import { type AdminLocation, type AdminPageID, adminLocation, isAdminPageID } from "./admin-pages";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function currentHash() {
  return window.location.hash;
}

/** 订阅当前管理位置及其元数据。 */
export function useAdminLocation(): AdminLocation {
  const hash = useSyncExternalStore(subscribe, currentHash, () => "");
  return adminLocation(hash);
}

/** 订阅当前打开的管理页面 ID。 */
export function useAdminPage(): AdminPageID {
  const location = useAdminLocation();
  return isAdminPageID(location.id) ? location.id : "overview";
}
