import { Button, Input, Kbd, Modal } from "@heroui/react";
import { IconSearch } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { usePermission } from "../features/auth/session";
import { useDisplayPreferences } from "../features/preferences/display";
import { isScreenLocked } from "../features/screen-lock/screen-lock";
import { useTranslate } from "../features/theme/preferences";
import { adminPages } from "./admin-pages";
import { UiIcon } from "./ui-icon";

/** 搜索并打开当前账号可访问的页面。 */
export function AdminSearch() {
  const t = useTranslate();
  const display = useDisplayPreferences();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const can = usePermission();
  const results = adminPages.filter(
    (location) =>
      can(location.permission) &&
      `${location.section} ${location.label} ${t(location.section)} ${t(location.label)}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!display.shortcuts || isScreenLocked()) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [display.shortcuts]);

  const open = (id: string) => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(0);
    window.location.hash = id;
  };

  const close = (next: boolean) => {
    setIsOpen(next);
    if (!next) {
      setQuery("");
      setActiveIndex(0);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        className="header-search-trigger"
        aria-label={t("搜索页面")}
        onPress={() => setIsOpen(true)}
      >
        <UiIcon icon={IconSearch} size={18} />
        <span className="header-search-label">{t("搜索")}</span>
        {display.shortcuts && <Kbd className="header-search-kbd">⌘K</Kbd>}
      </Button>
      <Modal isOpen={isOpen} onOpenChange={close}>
        <Modal.Backdrop>
          <Modal.Container placement="top">
            <Modal.Dialog className="header-search-dialog">
              <Modal.Header>
                <Input
                  autoFocus
                  className="input header-search-input"
                  aria-label={t("搜索页面")}
                  placeholder={t("搜索页面")}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setActiveIndex((index) => Math.max(index - 1, 0));
                    } else if (event.key === "Enter" && results[activeIndex]) {
                      event.preventDefault();
                      open(results[activeIndex].id);
                    }
                  }}
                />
              </Modal.Header>
              <Modal.Body>
                {results.length === 0 ? (
                  <p className="header-search-empty">没有匹配的页面</p>
                ) : (
                  <div className="header-search-results" role="listbox" aria-label="页面搜索结果">
                    {results.map((location, index) => (
                      <button
                        key={location.id}
                        type="button"
                        role="option"
                        aria-selected={index === activeIndex}
                        data-active={index === activeIndex}
                        className="header-search-result"
                        onClick={() => open(location.id)}
                        onMouseEnter={() => setActiveIndex(index)}
                      >
                        <UiIcon icon={location.icon} size={18} />
                        <span>{t(location.label)}</span>
                        <span className="header-search-result-section">{t(location.section)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
