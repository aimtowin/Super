import { type ReactNode, useMemo, useState } from "react";

import { AppSettingsNavigation } from "./AppSettingsNavigation";
import {
  AiSettingsPage,
  AssetsSettingsPage,
  AppearanceSettingsPage,
  BrowseSettingsPage,
  GeneralSettingsPage,
  PluginsSettingsPage,
} from "./AppSettingsPages";
import { McpSettingsPage } from "./McpSettingsPage";
import { SyncSettingsPage, type SyncServerSettingsCallbacks } from "./SyncSettingsPage";
import {
  PluginSettingsDetailPage,
  usePluginSettingsNavEntries,
} from "./plugin-settings-detail";
import {
  APP_SETTINGS_CATEGORIES,
  type AppSettingsCategoryId,
} from "./app-settings-sections";
import type { AiUiPreferences } from "./ai-ui-preferences";
import type { CanvasPreferences, CanvasCaptionAlign } from "./canvas-preferences";
import { Icon } from "./Icons";
import { iconActionAttrs } from "./icon-action-attrs";
import { useT } from "./i18n";
import type { SuperPluginManagerApi } from "../shared/plugin-manager-api";
import type { SuperMcpSettingsApi } from "../shared/mcp";
import { DialogShell } from "./ui/patterns";
import type {
  ModuleVisibilityModuleId,
  ModuleVisibilityPreferences,
} from "./module-visibility-preferences";

export interface AppSettingsDialogProps {
  open: boolean;
  activeCategory: AppSettingsCategoryId;
  onClose: () => void;
  onActiveCategoryChange: (category: AppSettingsCategoryId) => void;
  canvasPrefs: CanvasPreferences;
  onSetViewMode: (mode: CanvasPreferences["viewMode"]) => void;
  onSetCaptionAlign: (align: CanvasCaptionAlign) => void;
  onToggleField: (field: keyof CanvasPreferences["fields"]) => void;
  onToggleHoverAudioPlay: () => void;
  onToggleHoverVideoSound: () => void;
  aiUiPrefs: AiUiPreferences;
  aiConfigPanel: ReactNode;
  onToggleShowAiBadges: () => void;
  autoDetectImageSequences: boolean;
  onToggleAutoDetectImageSequences: () => void;
  rememberWindowState: boolean;
  onToggleRememberWindowState: () => void;
  onOpenAppLog?: () => void;
  onQuickStart?: () => void;
  onOpenExtensionReleases?: () => void;
  /**
   * 2.5.4: 插件管理改由独立窗口承载。设置中心的「插件」分类只列出带设置界面的
   * 插件并提供入口按钮；未接线时按钮禁用而不是隐藏，避免布局跳动。
   */
  onOpenPluginManager?: () => void;
  pluginApi?: SuperPluginManagerApi;
  pluginContributionRefreshKey?: string | null;
  libraryId?: string;
  mcpApi?: SuperMcpSettingsApi;
  syncServerCallbacks: SyncServerSettingsCallbacks;
  moduleVisibility: ModuleVisibilityPreferences;
  onToggleModule: (
    moduleId: ModuleVisibilityModuleId,
    visible: boolean,
  ) => void;
}

/**
 * Consolidated application preferences. The category rail deliberately keeps
 * stable settings discoverable without turning direct-manipulation workspace
 * state (panel widths, tree expansion) into another configuration screen.
 *
 * 2.5.4: the「插件」category is a first-class settings page. Its per-plugin
 * settings list lives inside the page (the old bottom plugin-settings group was
 * removed); selecting a plugin opens the shared detail inside the same
 * settings master layout and a back control returns to the list.
 *
 * The dialog body is a session component so closing the dialog unmounts the
 * per-plugin navigation state instead of persisting a stale detail selection
 * into the next open.
 */
export function AppSettingsDialog(props: AppSettingsDialogProps): ReactNode {
  if (!props.open) return null;
  return <AppSettingsDialogSession {...props} />;
}

function AppSettingsDialogSession({
  activeCategory,
  onClose,
  onActiveCategoryChange,
  canvasPrefs,
  onSetViewMode,
  onSetCaptionAlign,
  onToggleField,
  onToggleHoverAudioPlay,
  onToggleHoverVideoSound,
  aiUiPrefs,
  aiConfigPanel,
  onToggleShowAiBadges,
  autoDetectImageSequences,
  onToggleAutoDetectImageSequences,
  rememberWindowState,
  onToggleRememberWindowState,
  onOpenAppLog,
  onQuickStart,
  onOpenExtensionReleases,
  onOpenPluginManager,
  pluginApi,
  pluginContributionRefreshKey,
  libraryId,
  mcpApi,
  syncServerCallbacks,
  moduleVisibility,
  onToggleModule,
}: AppSettingsDialogProps): ReactNode {
  const t = useT();
  const [pluginSettingsPluginId, setPluginSettingsPluginId] = useState<string | null>(null);
  const [pluginSettingsRefreshKey, setPluginSettingsRefreshKey] = useState(0);
  const pluginSettingsRefreshToken = `${pluginContributionRefreshKey ?? ''}:${pluginSettingsRefreshKey}`;
  const pluginSettingsEntries = usePluginSettingsNavEntries(
    pluginApi,
    libraryId,
    pluginSettingsRefreshToken,
  );
  const activePluginEntry = useMemo(
    () => pluginSettingsEntries.find((entry) => entry.pluginId === pluginSettingsPluginId),
    [pluginSettingsEntries, pluginSettingsPluginId],
  );
  const activeCategoryDefinition = APP_SETTINGS_CATEGORIES.find(
    (category) => category.id === activeCategory,
  )!;
  const showingPluginSettings =
    activeCategory === "plugins" && pluginSettingsPluginId !== null;

  function handleClose() {
    setPluginSettingsPluginId(null);
    onClose();
  }

  function selectCategory(category: AppSettingsCategoryId) {
    setPluginSettingsPluginId(null);
    onActiveCategoryChange(category);
  }

  function openPluginSettings(pluginId: string) {
    setPluginSettingsPluginId(pluginId);
    setPluginSettingsRefreshKey((value) => value + 1);
  }

  function closePluginSettings() {
    setPluginSettingsPluginId(null);
  }

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
      role="presentation"
    >
      <DialogShell
        className="create-dialog app-settings-dialog"
        contentClassName="ui-dialog-shell__content--flush"
        dialogId="app-settings-dialog"
        headerActions={(
          <button
            className="dialog-close"
            onClick={handleClose}
            type="button"
            {...iconActionAttrs(t("common.close"))}
          >
            <Icon name="close" size={16} />
          </button>
        )}
        onRequestClose={handleClose}
        title={t("settings.title")}
      >
        <div className="app-settings-frame">
          <AppSettingsNavigation
            activeCategory={activeCategory}
            onSelectCategory={selectCategory}
          />
          <main
            aria-labelledby="app-settings-page-heading"
            className="app-settings-content"
            id={`app-settings-page-${activeCategory}`}
            role="tabpanel"
          >
            <div className="app-settings-page-heading">
              <h3 id="app-settings-page-heading">
                {showingPluginSettings
                  ? (activePluginEntry?.name ?? pluginSettingsPluginId)
                  : t(activeCategoryDefinition.labelKey)}
              </h3>
            </div>
            {activeCategory === "general" ? (
              <GeneralSettingsPage
                onQuickStart={onQuickStart}
                onOpenAppLog={onOpenAppLog}
                onOpenExtensionReleases={onOpenExtensionReleases}
                rememberWindowState={rememberWindowState}
                onToggleRememberWindowState={onToggleRememberWindowState}
              />
            ) : null}
            {activeCategory === "assets" ? (
              <AssetsSettingsPage
                autoDetectImageSequences={autoDetectImageSequences}
                onToggleAutoDetectImageSequences={onToggleAutoDetectImageSequences}
              />
            ) : null}
            {activeCategory === "appearance" ? (
              <AppearanceSettingsPage
                moduleVisibility={moduleVisibility}
                onToggleModule={onToggleModule}
              />
            ) : null}
            {activeCategory === "browse" ? (
              <BrowseSettingsPage
                canvasPrefs={canvasPrefs}
                onSetCaptionAlign={onSetCaptionAlign}
                onSetViewMode={onSetViewMode}
                onToggleField={onToggleField}
                onToggleHoverAudioPlay={onToggleHoverAudioPlay}
                onToggleHoverVideoSound={onToggleHoverVideoSound}
              />
            ) : null}
            {activeCategory === "ai" ? (
              <AiSettingsPage
                aiUiPrefs={aiUiPrefs}
                aiConfigPanel={aiConfigPanel}
                onToggleShowAiBadges={onToggleShowAiBadges}
              />
            ) : null}
            {activeCategory === "mcp" ? <McpSettingsPage api={mcpApi} onOpenAppLog={onOpenAppLog} /> : null}
            {activeCategory === "sync" ? (
              <SyncSettingsPage callbacks={syncServerCallbacks} />
            ) : null}
            {activeCategory === "plugins" && !showingPluginSettings ? (
              <PluginsSettingsPage
                entries={pluginSettingsEntries}
                onOpenPluginManager={onOpenPluginManager}
                onOpenPluginSettings={openPluginSettings}
                pluginApiAvailable={pluginApi !== undefined}
              />
            ) : null}
            {activeCategory === "plugins" && showingPluginSettings && pluginSettingsPluginId !== null ? (
              <>
                <div className="app-settings-plugin-detail-header">
                  <button
                    className="secondary-button app-settings-plugin-back"
                    onClick={closePluginSettings}
                    type="button"
                  >
                    <Icon name="chevron-left" size={14} />
                    {t("settings.pluginSettingsBack")}
                  </button>
                </div>
                <PluginSettingsDetailPage
                  libraryId={libraryId}
                  pluginApi={pluginApi}
                  pluginId={pluginSettingsPluginId}
                  refreshKey={pluginSettingsRefreshToken}
                />
              </>
            ) : null}
          </main>
        </div>
      </DialogShell>
    </div>
  );
}