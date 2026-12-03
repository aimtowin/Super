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
 * 2.5.4：独立「插件管理」窗口。
 *
 * 安装、信任、启停、更新、回滚与 Safe Mode 全部复用 PluginSettingsPage；
 * 带设置界面的插件可在窗口内进入设置详情。窗口标题与按钮文案统一使用
 * 「插件管理 / 插件」（i18n catalog）。
 *
 * The window body is a session component: closing the manager unmounts the
 * per-plugin detail state so reopening always lands on the installation list.
 */
export function PluginManagerDialog(props: PluginManagerDialogProps): ReactNode {
  if (!props.open) return null;
  return <PluginManagerDialogSession {...props} />;
}

function PluginManagerDialogSession({
  libraryId,
  pluginApi,
  refreshKey,
  onClose,
}: PluginManagerDialogProps): ReactNode {
  const t = useT();
  const [activePluginId, setActivePluginId] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const navToken = `${refreshKey ?? ""}:${refreshToken}`;
  const entries = usePluginSettingsNavEntries(pluginApi, libraryId, navToken);
  const activeEntry = entries.find((entry) => entry.pluginId === activePluginId);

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
              <div className="plugin-manager-detail-header">
                <button
                  className="secondary-button plugin-manager-back"
                  onClick={() => setActivePluginId(null)}
                  type="button"
                >
                  <Icon name="chevron-left" size={14} />
                  {t("settings.pluginManagerBack")}
                </button>
              </div>
              <PluginSettingsDetailPage
                libraryId={libraryId}
                pluginApi={pluginApi}
                pluginId={activePluginId}
                refreshKey={navToken}
              />
            </div>
          )}
        </div>
      </DialogShell>
    </div>
  );
}