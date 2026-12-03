import { useState, type ReactNode } from "react";
import { useViewerPreferences, updateViewerPreferences, type ViewerChromeMode } from './viewer-preferences';

import {
  APP_SETTINGS_CANVAS_BADGE_FIELD_OPTIONS,
  APP_SETTINGS_CANVAS_CAPTION_FIELD_OPTIONS,
  APP_SETTINGS_CAPTION_ALIGN_OPTIONS,
  APP_SETTINGS_LOCALE_OPTIONS,
} from "./app-settings-sections";
import type { AiUiPreferences } from "./ai-ui-preferences";
import type { CanvasCaptionAlign, CanvasPreferences } from "./canvas-preferences";
import { useElevation } from "./ElevationProvider";
import { useInspectorCardFeel } from "./InspectorCardFeelProvider";
import {
  loadImportConflictPreferences,
  saveImportConflictPreferences,
} from "./import-conflict-preferences";
import type {
  ImportConflictPreferences,
  RememberedDuplicateDecision,
  RememberedNameConflictDecision,
} from "./import-conflict-preferences";
import { Icon } from "./Icons";
import { iconActionAttrs } from "./icon-action-attrs";
import { useLocale, useT } from "./i18n";
import {
  SHADOW_LEVEL_MAX,
  SHADOW_LEVEL_MIN,
  clampShadowLevel,
} from "./shadow-preferences";
import { useMenuAcrylic } from "./MenuAcrylicProvider";
import {
  MENU_ACRYLIC_LEVEL_MAX,
  MENU_ACRYLIC_LEVEL_MIN,
  clampMenuAcrylicLevel,
} from "./menu-acrylic-preferences";
import { SettingsCard, SettingsDisclosure } from "./ui/patterns";
import {
  APP_FONT_FAMILY_IDS,
  appFontFamilyLabelKey,
  appFontFamilyStack,
} from "./theme/font-family-preferences";
import type {
  ModuleVisibilityModuleId,
  ModuleVisibilityPreferences,
} from "./module-visibility-preferences";
import type { PluginSettingsNavEntry } from "./plugin-settings-detail";
import { Slider, Switch } from "./ui/primitives";
import {
  BackgroundSettings,
  AppFontColorPicker,
  ThemeContrastControl,
  ThemeModePicker,
  ThemeProfilePicker,
} from "./theme/ThemeAppearanceControls";
import { ThemeColorSettings } from "./theme/ThemeColorSettings";
import { useTheme } from "./theme/ThemeProvider";
import {
  APP_FONT_SIZE_LEVELS,
  APP_FONT_SIZE_REFERENCE_LABEL,
  clampAppFontSizeLevel,
} from "./theme/font-size-preferences";

const SHADOW_LEVEL_TICKS = [0, 1, 2, 3] as const;
const MENU_ACRYLIC_LEVEL_TICKS = [0, 1, 2, 3] as const;

type SettingsToggleRowProps = {
  checked: boolean;
  hint: string;
  label: string;
  onChange: () => void;
};

function SettingsToggleRow({
  checked,
  hint,
  label,
  onChange,
}: SettingsToggleRowProps): ReactNode {
  return (
    <label className="app-settings-toggle-row">
      <span className="app-settings-row-copy">
        <strong>{label}</strong>
        <span>{hint}</span>
      </span>
      <Switch
        aria-label={label}
        checked={checked}
        onCheckedChange={onChange}
      />
    </label>
  );
}

export function GeneralSettingsPage({
  onOpenAppLog,
  onOpenExtensionReleases,
  onQuickStart,
  rememberWindowState = true,
  onToggleRememberWindowState,
}: {
  onQuickStart?: () => void;
  onOpenAppLog?: () => void;
  onOpenExtensionReleases?: () => void;
  rememberWindowState?: boolean;
  onToggleRememberWindowState?: () => void;
} = {}): ReactNode {
  const { t, preference: localePreference, setLocale } = useLocale();
  return (
    <>
      {onQuickStart && <SettingsCard>
        <div className="app-settings-action-row">
          <div className="app-settings-row-copy">
            <strong>{t("quickStart.title")}</strong>
            <span>{t("quickStart.replayHint")}</span>
          </div>
          <button className="secondary-button" type="button" onClick={onQuickStart}>{t("quickStart.replay")}</button>
        </div>
      </SettingsCard>}
      <SettingsCard>
        <div className="app-settings-row app-settings-row-stack">
          <div className="app-settings-row-copy">
            <strong>{t("shell.language")}</strong>
            <span>{t("settings.languageHint")}</span>
          </div>
          <div
            aria-label={t("shell.language")}
            className="app-settings-option-group"
            role="radiogroup"
          >
            {APP_SETTINGS_LOCALE_OPTIONS.map((option) => (
              <button
                aria-checked={localePreference === option.value}
                className="app-settings-option"
                key={option.value}
                onClick={() => setLocale(option.value)}
                role="radio"
                type="button"
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        </div>
      </SettingsCard>
      {onToggleRememberWindowState ? (
        <SettingsCard>
          <SettingsToggleRow
            checked={rememberWindowState}
            hint={t("settings.rememberWindowStateHint")}
            label={t("settings.rememberWindowState")}
            onChange={onToggleRememberWindowState}
          />
        </SettingsCard>
      ) : null}
      {onOpenAppLog ? (
        <SettingsCard>
          <div className="app-settings-action-row">
            <div className="app-settings-row-copy">
              <strong>{t("settings.diagnosticsTitle")}</strong>
              <span>{t("settings.diagnosticsHint")}</span>
            </div>
            <button className="secondary-button" onClick={onOpenAppLog} type="button">
              {t("settings.viewDiagnostics")}
            </button>
          </div>
        </SettingsCard>
      ) : null}
      <SettingsCard>
        <div className="app-settings-row app-settings-row-stack">
          <div className="app-settings-row-copy">
            <strong>{t("settings.browserExtensionTitle")}</strong>
            <span>{t("settings.browserExtensionIntro")}</span>
          </div>
          {onOpenExtensionReleases ? (
            <button
              className="secondary-button app-settings-download-button"
              onClick={onOpenExtensionReleases}
              type="button"
            >
              {t("settings.browserExtensionDownload")}
            </button>
          ) : null}
          <ol className="app-settings-help-list">
            <li>{t("settings.browserExtensionStepDownload")}</li>
            <li>{t("settings.browserExtensionStepExtract")}</li>
            <li>{t("settings.browserExtensionStepLoad")}</li>
            <li>{t("settings.browserExtensionFirefoxStepInstall")}</li>
          </ol>
          <p className="app-settings-help-note">
            {t("settings.browserExtensionNote")}
          </p>
        </div>
      </SettingsCard>
    </>
  );
}

type RememberedImportConflict = {
  key: "nameConflict" | "duplicate";
  label: string;
  value: string;
};

function rememberedImportConflictEntries(
  preferences: ImportConflictPreferences,
  t: ReturnType<typeof useT>,
): RememberedImportConflict[] {
  const entries: RememberedImportConflict[] = [];
  const nameDecisionLabels: Record<RememberedNameConflictDecision, string> = {
    "keep-both": t("dialog.conflicts.autoRename"),
    replace: t("dialog.conflicts.replace"),
    skip: t("dialog.conflicts.skip"),
  };
  const duplicateDecisionLabels: Record<RememberedDuplicateDecision, string> = {
    skip: t("dialog.conflicts.skip"),
    "create-copy": t("dialog.conflicts.importAnyway"),
    merge: t("dialog.conflicts.importAnyway"),
  };
  if (preferences.nameConflict !== null) {
    entries.push({
      key: "nameConflict",
      label: t("settings.importConflictRememberName"),
      value: nameDecisionLabels[preferences.nameConflict],
    });
  }
  if (preferences.duplicate !== null) {
    entries.push({
      key: "duplicate",
      label: t("settings.importConflictRememberDuplicate"),
      value: duplicateDecisionLabels[preferences.duplicate],
    });
  }
  return entries;
}

export function AssetsSettingsPage({
  autoDetectImageSequences = true,
  onToggleAutoDetectImageSequences,
}: {
  autoDetectImageSequences?: boolean;
  onToggleAutoDetectImageSequences?: () => void;
} = {}): ReactNode {
  const t = useT();
  const [importConflictPreferences, setImportConflictPreferences] = useState(() =>
    loadImportConflictPreferences(),
  );
  const rememberedEntries = rememberedImportConflictEntries(
    importConflictPreferences,
    t,
  );

  function clearRememberedPreference(
    key: RememberedImportConflict["key"],
  ): void {
    const next = {
      ...importConflictPreferences,
      [key]: null,
    } as ImportConflictPreferences;
    saveImportConflictPreferences(next);
    setImportConflictPreferences(next);
  }

  return (
    <>
      {onToggleAutoDetectImageSequences ? (
        <SettingsCard>
          <SettingsToggleRow
            checked={autoDetectImageSequences}
            hint={t("settings.imageSequenceAutoDetectHint")}
            label={t("settings.imageSequenceAutoDetect")}
            onChange={onToggleAutoDetectImageSequences}
          />
        </SettingsCard>
      ) : null}
      <SettingsCard>
        <div className="app-settings-row-copy">
          <strong>{t("settings.importConflictRemember")}</strong>
          <span>{t("settings.importConflictRememberHint")}</span>
        </div>
        {rememberedEntries.length > 0 ? (
          <div
            aria-label={t("settings.importConflictRemember")}
            className="app-settings-memory-chips"
            role="list"
          >
            {rememberedEntries.map((entry) => (
              <div className="app-settings-memory-chip" key={entry.key} role="listitem">
                <span className="app-settings-memory-chip-copy">
                  <span className="app-settings-memory-chip-label">{entry.label}</span>
                  <span className="app-settings-memory-chip-value">{entry.value}</span>
                </span>
                <button
                  className="app-settings-memory-chip-remove"
                  onClick={() => clearRememberedPreference(entry.key)}
                  type="button"
                  {...iconActionAttrs(t("settings.importConflictRememberClear"))}
                >
                  <Icon name="close" size={12} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <span className="app-settings-empty-hint">
            {t("settings.importConflictRememberEmpty")}
          </span>
        )}
      </SettingsCard>
    </>
  );
}

export function AppearanceSettingsPage({
  moduleVisibility,
  onToggleModule,
}: {
  moduleVisibility: ModuleVisibilityPreferences;
  onToggleModule: (
    moduleId: ModuleVisibilityModuleId,
    visible: boolean,
  ) => void;
}): ReactNode {
  const t = useT();
  const {
    fontFamilyId,
    fontSizeLevel,
    setFontFamilyId,
    setFontSizeLevel,
  } = useTheme();
  const { preferences: shadowPrefs, setLevel: setShadowLevel } = useElevation();
  const { preferences: menuAcrylicPrefs, setLevel: setMenuAcrylicLevel } =
    useMenuAcrylic();
  const { enabled: inspectorCardFeelEnabled, toggle: toggleInspectorCardFeel } =
    useInspectorCardFeel();

  return (
    <SettingsCard className="app-settings-appearance-card">
      <div className="app-settings-theme-section">
        <div className="app-settings-theme-summary">
          <div className="app-settings-row-copy">
            <strong>{t("shell.theme")}</strong>
            <span>{t("settings.themeHint")}</span>
          </div>
          <ThemeModePicker />
        </div>
        <ThemeProfilePicker />
        <ThemeContrastControl />
      </div>
      <div className="app-settings-card-divider" />
      <ThemeColorSettings />
      <div className="app-settings-card-divider" />
      <SettingsDisclosure
        hint={t("settings.backgroundSectionHint")}
        title={t("settings.backgroundSection")}
      >
        <BackgroundSettings />
      </SettingsDisclosure>
      <div className="app-settings-card-divider" />
      <AppFontColorPicker />
      <div className="app-settings-card-divider" />
      <div className="app-settings-row-copy">
        <strong>{t("settings.appFontFamilySection")}</strong>
        <span>{t("settings.appFontFamilyHint")}</span>
      </div>
      <div
        aria-label={t("settings.appFontFamilySection")}
        className="app-settings-font-family-options"
        role="radiogroup"
      >
        {APP_FONT_FAMILY_IDS.map((id) => {
          const selected = fontFamilyId === id;
          return (
            <button
              aria-checked={selected}
              className={`app-settings-font-family-option${selected ? " is-active" : ""}`}
              key={id}
              onClick={() => setFontFamilyId(id)}
              role="radio"
              type="button"
            >
              <span
                aria-hidden="true"
                className="app-settings-font-family-sample"
                style={
                  appFontFamilyStack(id) === null
                    ? undefined
                    : { fontFamily: appFontFamilyStack(id) ?? undefined }
                }
              >
                Aa 字体
              </span>
              <span className="app-settings-font-family-label">
                {t(appFontFamilyLabelKey(id))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="app-settings-card-divider" />
      <div className="app-settings-row-copy">
        <strong>{t("settings.appFontSizeSection")}</strong>
        <span>{t("settings.appFontSizeHint")}</span>
      </div>
      <div className="app-settings-elevation-scale app-settings-font-size-scale">
        <div className="app-settings-elevation-rail">
          <Slider
            aria-label={t("settings.appFontSizeSection")}
            valueText={t(`settings.appFontSizeLevel${fontSizeLevel}` as const)}
            className="app-settings-elevation-slider"
            max={6}
            min={1}
            onValueChange={(value) =>
              setFontSizeLevel(clampAppFontSizeLevel(value))
            }
            step={1}
            value={fontSizeLevel}
          />
          <div aria-hidden="true" className="app-settings-elevation-ticks">
            {APP_FONT_SIZE_LEVELS.map((level) => (
              <button
                className={
                  fontSizeLevel === level
                    ? "app-settings-elevation-tick is-active"
                    : "app-settings-elevation-tick"
                }
                key={level}
                onClick={() => setFontSizeLevel(level)}
                type="button"
              >
                <span className="app-settings-elevation-tick-mark" />
                <span className="app-settings-elevation-tick-label">
                  {level}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="app-settings-font-size-reference">
        <span>{t("settings.appFontSizeReferenceLabel")}</span>
        <span className="app-settings-font-size-reference-values">
          {APP_FONT_SIZE_REFERENCE_LABEL}
        </span>
        <span>px</span>
      </div>
      <div className="app-settings-card-divider" />
      <div className="app-settings-row-copy">
        <strong>{t("settings.elevationSection")}</strong>
        <span>{t("settings.elevationHint")}</span>
      </div>
      <div className="app-settings-elevation-scale">
        <div className="app-settings-elevation-rail">
          <Slider
            aria-label={t("settings.elevationSection")}
            className="app-settings-elevation-slider"
            max={SHADOW_LEVEL_MAX}
            min={SHADOW_LEVEL_MIN}
            onValueChange={(value) => setShadowLevel(clampShadowLevel(value))}
            step={1}
            value={shadowPrefs.level}
          />
          <div aria-hidden="true" className="app-settings-elevation-ticks">
            {SHADOW_LEVEL_TICKS.map((tick) => (
              <button
                className={
                  shadowPrefs.level === tick
                    ? "app-settings-elevation-tick is-active"
                    : "app-settings-elevation-tick"
                }
                key={tick}
                onClick={() => setShadowLevel(tick)}
                type="button"
              >
                <span className="app-settings-elevation-tick-mark" />
                <span className="app-settings-elevation-tick-label">
                  {tick}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="app-settings-elevation-ends">
          <span>{t("settings.elevationOff")}</span>
          <span>{t("settings.elevationStrong")}</span>
        </div>
      </div>
      <div className="app-settings-card-divider" />
      <div className="app-settings-row-copy">
        <strong>{t("settings.menuAcrylicSection")}</strong>
        <span>{t("settings.menuAcrylicHint")}</span>
      </div>
      <div className="app-settings-elevation-scale">
        <div className="app-settings-elevation-rail">
          <Slider
            aria-label={t("settings.menuAcrylicSection")}
            className="app-settings-elevation-slider"
            max={MENU_ACRYLIC_LEVEL_MAX}
            min={MENU_ACRYLIC_LEVEL_MIN}
            onValueChange={(value) => setMenuAcrylicLevel(clampMenuAcrylicLevel(value))}
            step={1}
            value={menuAcrylicPrefs.level}
          />
          <div aria-hidden="true" className="app-settings-elevation-ticks">
            {MENU_ACRYLIC_LEVEL_TICKS.map((tick) => (
              <button
                className={
                  menuAcrylicPrefs.level === tick
                    ? "app-settings-elevation-tick is-active"
                    : "app-settings-elevation-tick"
                }
                key={tick}
                onClick={() => setMenuAcrylicLevel(tick)}
                type="button"
              >
                <span className="app-settings-elevation-tick-mark" />
                <span className="app-settings-elevation-tick-label">
                  {t(`settings.menuAcrylicLevel${tick}` as const)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="app-settings-card-divider" />
      {/* 2.5.1 阶段 5：「自定义模块布局」入口在本页；显隐偏好与 Ribbon 的
          「窗口与模块」页签共用同一份应用全局状态。 */}
      <div className="app-settings-row-copy">
        <strong>{t("settings.moduleLayoutSection")}</strong>
        <span>{t("settings.moduleLayoutHint")}</span>
      </div>
      <div className="app-settings-module-layout">
        <SettingsToggleRow
          checked={moduleVisibility.directoryTree}
          hint={t("settings.moduleLayoutDirectoryTreeHint")}
          label={t("ribbon.moduleDirectoryTree")}
          onChange={() =>
            onToggleModule("directoryTree", !moduleVisibility.directoryTree)
          }
        />
        <SettingsToggleRow
          checked={moduleVisibility.collections}
          hint={t("settings.moduleLayoutCollectionsHint")}
          label={t("ribbon.moduleCollections")}
          onChange={() =>
            onToggleModule("collections", !moduleVisibility.collections)
          }
        />
        <SettingsToggleRow
          checked={moduleVisibility.inspector}
          hint={t("settings.moduleLayoutInspectorHint")}
          label={t("ribbon.moduleInspector")}
          onChange={() =>
            onToggleModule("inspector", !moduleVisibility.inspector)
          }
        />
      </div>
      <div className="app-settings-card-divider" />
      <SettingsToggleRow
        checked={inspectorCardFeelEnabled}
        hint={t("settings.inspectorCardFeelHint")}
        label={t("settings.inspectorCardFeel")}
        onChange={toggleInspectorCardFeel}
      />
    </SettingsCard>
  );
}

export type BrowseSettingsPageProps = {
  canvasPrefs: CanvasPreferences;
  onSetViewMode: (mode: CanvasPreferences["viewMode"]) => void;
  onSetCaptionAlign: (align: CanvasCaptionAlign) => void;
  onToggleField: (field: keyof CanvasPreferences["fields"]) => void;
  onToggleHoverAudioPlay: () => void;
  onToggleHoverVideoSound: () => void;
};

export function BrowseSettingsPage({
  canvasPrefs,
  onSetViewMode,
  onSetCaptionAlign,
  onToggleField,
  onToggleHoverAudioPlay,
  onToggleHoverVideoSound,
}: BrowseSettingsPageProps): ReactNode {
  const t = useT();
  const viewerPrefs = useViewerPreferences();
  return (
    <SettingsCard>
      <div className="app-settings-row app-settings-row-stack">
        <div className="app-settings-row-copy">
          <strong>{t("settings.viewMode")}</strong>
          <span>{t("settings.canvasHint")}</span>
        </div>
        <div
          aria-label={t("settings.viewMode")}
          className="app-settings-option-group"
          role="radiogroup"
        >
          <button
            aria-checked={canvasPrefs.viewMode === "grid"}
            className="app-settings-option"
            onClick={() => onSetViewMode("grid")}
            role="radio"
            type="button"
          >
            {t("toolbar.gridView")}
          </button>
          <button
            aria-checked={canvasPrefs.viewMode === "masonry"}
            className="app-settings-option"
            onClick={() => onSetViewMode("masonry")}
            role="radio"
            type="button"
          >
            {t("toolbar.masonryView")}
          </button>
        </div>
      </div>
      <div className="app-settings-card-divider" />
      <div className="app-settings-row-copy">
        <strong>{t("settings.cardFields")}</strong>
        <span>{t("settings.cardFieldsHint")}</span>
      </div>
      <div className="app-settings-inline-checks">
        {APP_SETTINGS_CANVAS_CAPTION_FIELD_OPTIONS.map((option) => (
          <label className="app-settings-inline-check" key={option.field}>
            <input
              checked={canvasPrefs.fields[option.field]}
              onChange={() => onToggleField(option.field)}
              type="checkbox"
            />
            <span>{t(option.labelKey)}</span>
          </label>
        ))}
      </div>
      <div className="app-settings-card-divider" />
      <div className="app-settings-row app-settings-row-stack">
        <div className="app-settings-row-copy">
          <strong>{t("settings.cardCaptionAlign")}</strong>
          <span>{t("settings.cardCaptionAlignHint")}</span>
        </div>
        <div
          aria-label={t("settings.cardCaptionAlign")}
          className="app-settings-option-group"
          role="radiogroup"
        >
          {APP_SETTINGS_CAPTION_ALIGN_OPTIONS.map((option) => (
            <button
              aria-checked={canvasPrefs.captionAlign === option.value}
              className="app-settings-option"
              key={option.value}
              onClick={() => onSetCaptionAlign(option.value)}
              role="radio"
              type="button"
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </div>
      <div className="app-settings-card-divider" />
      <div className="app-settings-row-copy">
        <strong>{t("settings.cardBadges")}</strong>
        <span>{t("settings.cardBadgesHint")}</span>
      </div>
      <div className="app-settings-inline-checks">
        {APP_SETTINGS_CANVAS_BADGE_FIELD_OPTIONS.map((option) => (
          <label className="app-settings-inline-check" key={option.field}>
            <input
              checked={canvasPrefs.fields[option.field]}
              onChange={() => onToggleField(option.field)}
              type="checkbox"
            />
            <span>{t(option.labelKey)}</span>
          </label>
        ))}
      </div>
      <div className="app-settings-card-divider" />
      <SettingsToggleRow
        checked={canvasPrefs.hoverAudioPlay}
        hint={t("settings.hoverAudioPlayHint")}
        label={t("settings.hoverAudioPlay")}
        onChange={onToggleHoverAudioPlay}
      />
      <SettingsToggleRow
        checked={canvasPrefs.hoverVideoSound}
        hint={t("settings.hoverVideoSoundHint")}
        label={t("settings.hoverVideoSound")}
        onChange={onToggleHoverVideoSound}
      />
      <div className="app-settings-card-divider" />
      <div className="app-settings-row app-settings-row-stack">
        <div className="app-settings-row-copy">
          <strong>{t('viewerUpgrade.chrome')}</strong>
          <span>{t('viewerUpgrade.chromeHint')}</span>
        </div>
        <div className="app-settings-option-group" role="radiogroup" aria-label={t('viewerUpgrade.chrome')}>
          {(['proximity', 'idle', 'always'] as ViewerChromeMode[]).map(mode => (
            <button key={mode} className="app-settings-option" role="radio" type="button"
              aria-checked={viewerPrefs.chromeMode === mode}
              onClick={() => updateViewerPreferences({ chromeMode: mode })}>{t(`viewerUpgrade.${mode}`)}</button>
          ))}
        </div>
      </div>
      <SettingsToggleRow checked={viewerPrefs.hideMissingLinked} label={t('viewerUpgrade.hideMissing')}
        hint={t('viewerUpgrade.hideMissingHint')} onChange={() => updateViewerPreferences({ hideMissingLinked: !viewerPrefs.hideMissingLinked })} />
    </SettingsCard>
  );
}

export type AiSettingsPageProps = {
  aiUiPrefs: AiUiPreferences;
  aiConfigPanel: ReactNode;
  onToggleShowAiBadges: () => void;
};

export function AiSettingsPage({
  aiUiPrefs,
  aiConfigPanel,
  onToggleShowAiBadges,
}: AiSettingsPageProps): ReactNode {
  const t = useT();
  return (
    <SettingsCard>
      {aiConfigPanel}
      <div className="app-settings-card-divider" />
      <SettingsToggleRow
        checked={aiUiPrefs.showAiBadges}
        hint={t("settings.showAiBadgesHint")}
        label={t("settings.showAiBadges")}
        onChange={onToggleShowAiBadges}
      />
    </SettingsCard>
  );
}

export type PluginsSettingsPageProps = {
  /** Installed plugins that expose settings UI (host fields or iframe pages). */
  entries: readonly PluginSettingsNavEntry[];
  onOpenPluginManager?: () => void;
  onOpenPluginSettings: (pluginId: string) => void;
  pluginApiAvailable?: boolean;
};

/**
 * 2.5.4「插件」设置分类：插件设置列表 + 打开插件管理窗口的入口。
 *
 * 安装、信任、启停、更新与回滚仍由独立插件管理窗口负责；本页只负责把带设置
 * 界面的插件收进设置中心母版，点击条目后在同一页内打开该插件的设置详情。
 */
export function PluginsSettingsPage({
  entries,
  onOpenPluginManager,
  onOpenPluginSettings,
  pluginApiAvailable = true,
}: PluginsSettingsPageProps): ReactNode {
  const t = useT();
  return (
    <>
      <SettingsCard>
        <div className="app-settings-action-row">
          <div className="app-settings-row-copy">
            <strong>{t("settings.pluginsTitle")}</strong>
            <span>{t("settings.pluginsManagerDescription")}</span>
          </div>
          <button
            className="secondary-button"
            disabled={onOpenPluginManager === undefined}
            onClick={() => onOpenPluginManager?.()}
            type="button"
          >
            {t("settings.pluginsOpenManager")}
          </button>
        </div>
      </SettingsCard>
      <SettingsCard>
        <div className="app-settings-row-copy">
          <strong>{t("settings.pluginsSettingsAvailableTitle")}</strong>
          <span>{t("settings.pluginsSettingsAvailableHint")}</span>
        </div>
        {!pluginApiAvailable ? (
          <p className="app-settings-empty-hint">
            {t("settings.pluginUnavailable")}
          </p>
        ) : entries.length === 0 ? (
          <div className="app-settings-plugin-empty">
            <p className="app-settings-empty-hint">
              {t("settings.pluginSettingsNavEmpty")}
            </p>
            <p className="app-settings-help-note">
              {t("settings.pluginSettingsEmptyHint")}
            </p>
          </div>
        ) : (
          <div
            aria-label={t("settings.pluginsSettingsAvailableTitle")}
            className="app-settings-plugin-list"
            role="list"
          >
            {entries.map((entry) => (
              <div
                className="app-settings-plugin-list-item"
                key={entry.pluginId}
                role="listitem"
              >
                <button
                  className="app-settings-plugin-entry"
                  onClick={() => onOpenPluginSettings(entry.pluginId)}
                  type="button"
                >
                  <span className="app-settings-plugin-entry-copy">
                    <strong>{entry.name}</strong>
                    <span>{entry.pluginId}</span>
                  </span>
                  <Icon name="chevron-right" size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </SettingsCard>
    </>
  );
}
