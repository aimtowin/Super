import { useState, type ReactNode } from "react";

import type { SuperPluginManagerApi } from "../shared/plugin-manager-api";
import { Icon } from "./Icons";
import { iconActionAttrs } from "./icon-action-attrs";
import { useT } from "./i18n";
import {
  PluginSettingsDetailPage,
  usePluginSettingsNavEntries,
} from "./plugin-settings-detail";
import { PluginSettingsPage } from "./PluginSettingsPage";
import { DialogShell } from "./ui/patterns";

export interface PluginManagerDialogProps {
  open: boolean;
  libraryId: string | undefined;
  pluginApi: SuperPluginManagerApi | undefined;
  refreshKey: string | null;
  onClose: () => void;
}

/**
 * 2.5.1 阶段 3：拓展管理从「设置 > 拓展」分类迁出，成为独立的管理窗口。
 *
 * 阶段 5 的「常用」页签「拓展」按钮直接打开本窗口；设置对话框只保留底部
 * 可展开的「拓展设置」及各拓展贡献的配置页。安装、更新、卸载、启停、
 * 信任与权限流程全部复用原 PluginSettingsPage，不删除任何能力。
 */
export function PluginManagerDialog({
  open,
  libraryId,
  pluginApi,
  refreshKey,
  onClose,
}: PluginManagerDialogProps): ReactNode {
  const t = useT();
  const [activePluginId, setActivePluginId] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const navToken = `${refreshKey ?? ""}:${refreshToken}`;
  const entries = usePluginSettingsNavEntries(
    pluginApi,
    libraryId,
    open ? navToken : null,
  );
  const activeEntry = entries.find((entry) => entry.pluginId === activePluginId);

  if (!open) return null;

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <DialogShell
        className="create-dialog app-settings-dialog plugin-manager-dialog"
        contentClassName="ui-dialog-shell__content--flush"
        dialogId="plugin-manager-dialog"
        headerActions={(
          <button
            className="dialog-close"
            onClick={onClose}
            type="button"
            {...iconActionAttrs(t("common.close"))}
          >
            <Icon name="close" size={16} />
          </button>
        )}
        onRequestClose={onClose}
        title={activePluginId === null
          ? t("settings.pluginsTitle")
          : (activeEntry?.name ?? activePluginId)}
      >
        <div className="plugin-manager-body">
          {activePluginId === null ? (
            <PluginSettingsPage
              api={pluginApi}
              libraryId={libraryId}
              onOpenPluginSettings={(pluginId) => {
                setActivePluginId(pluginId);
                setRefreshToken((value) => value + 1);
              }}
              refreshKey={navToken}
            />
          ) : (
            <div className="plugin-manager-detail">
              <button
                className="secondary-button plugin-manager-back"
                onClick={() => setActivePluginId(null)}
                type="button"
              >
                <Icon name="chevron-left" size={14} />
                {t("settings.pluginsTitle")}
              </button>
              <PluginSettingsDetailPage
                libraryId={libraryId}
                pluginApi={pluginApi}
                pluginId={activePluginId}
                pluginName={activeEntry?.name ?? activePluginId}
                refreshKey={navToken}
              />
            </div>
          )}
        </div>
      </DialogShell>
    </div>
  );
}