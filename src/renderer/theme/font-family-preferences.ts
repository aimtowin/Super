import { z } from "zod";

import type { ThemePreferencesStorage } from "./theme-preferences";

// ---------------------------------------------------------------------------
// Global UI font-family presets (2.5.1 stage 7)
// ---------------------------------------------------------------------------

/**
 * 全局界面字体预设。
 *
 * - `system`：平台默认字体栈（Windows 上当前以随包 HarmonyOS Sans SC 起始）。
 * - `microsoft-yahei-ui`：Windows 自带中文界面字体，不额外打包。
 * - `noto-sans-sc`：复用工程已有的 Noto Sans SC 变量字体资源（2.5.5 起的默认值）。
 * - `harmonyos-sans-sc`：复用工程已有的随包 HarmonyOS Sans SC（仅 Windows）。
 *
 * 默认值为 `noto-sans-sc`：首次安装/无保存配置时界面使用 Noto Sans SC；已保存
 * 的字体偏好（含旧版的 `system`）继续优先，因此老用户外观不变。
 *
 * 只影响应用统一管理的界面文字；文档作者字体、字体文件预览、等宽代码区域与
 * 系统原生对话框不在作用范围内（等宽 token 与预览字体各自独立）。
 */
export const APP_FONT_FAMILY_IDS = [
  "system",
  "microsoft-yahei-ui",
  "noto-sans-sc",
  "harmonyos-sans-sc",
] as const;

export type AppFontFamilyId = (typeof APP_FONT_FAMILY_IDS)[number];

export const APP_FONT_FAMILY_PREFERENCES_KEY = "superApi.font-family.v1";
/** First-run / empty-storage preset (2.5.5 product default: Noto Sans SC). */
export const DEFAULT_APP_FONT_FAMILY_ID: AppFontFamilyId = "noto-sans-sc";

const appFontFamilyPreferencesSchema = z.strictObject({
  version: z.literal(1),
  fontFamilyId: z.enum(APP_FONT_FAMILY_IDS),
});

export type AppFontFamilyPreferences = z.infer<
  typeof appFontFamilyPreferencesSchema
>;

export const DEFAULT_APP_FONT_FAMILY_PREFERENCES: AppFontFamilyPreferences = {
  version: 1,
  fontFamilyId: DEFAULT_APP_FONT_FAMILY_ID,
};

/** CSS custom property read by both root font stacks (styles.css / tokens.css). */
export const APP_FONT_FAMILY_CSS_VAR = "--app-font-family";

/**
 * Explicit font stacks for each preset. `null` means "no override": the
 * existing platform/CJK fallback stacks keep applying, so `system` is a true
 * no-op for current users.
 *
 * Every stack keeps a CJK fallback so missing glyphs never turn into tofu, and
 * no stack relies on a runtime download.
 */
export function appFontFamilyStack(id: AppFontFamilyId): string | null {
  switch (id) {
    case "system":
      return null;
    case "microsoft-yahei-ui":
      return '"Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", "Noto Sans SC Variable", sans-serif';
    case "noto-sans-sc":
      return '"Noto Sans SC Variable", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI", sans-serif';
    case "harmonyos-sans-sc":
      return '"HarmonyOS Sans SC", "Segoe UI Variable", "Segoe UI", "Microsoft YaHei UI", "Noto Sans SC Variable", sans-serif';
  }
}

/** Stable i18n key for each preset label (hyphen-free object keys). */
export function appFontFamilyLabelKey(
  id: AppFontFamilyId,
):
  | "settings.appFontFamilySystem"
  | "settings.appFontFamilyMicrosoftYaheiUi"
  | "settings.appFontFamilyNotoSansSc"
  | "settings.appFontFamilyHarmonyosSansSc" {
  switch (id) {
    case "microsoft-yahei-ui":
      return "settings.appFontFamilyMicrosoftYaheiUi";
    case "noto-sans-sc":
      return "settings.appFontFamilyNotoSansSc";
    case "harmonyos-sans-sc":
      return "settings.appFontFamilyHarmonyosSansSc";
    case "system":
    default:
      return "settings.appFontFamilySystem";
  }
}

function resolveStorage(storage?: ThemePreferencesStorage): ThemePreferencesStorage {
  if (storage) return storage;
  const ls = (globalThis as { localStorage?: ThemePreferencesStorage }).localStorage;
  if (!ls) {
    throw new Error(
      "AppFontFamilyPreferences: no storage provided and globalThis.localStorage is not available.",
    );
  }
  return ls;
}

export function loadAppFontFamilyPreferences(
  storage?: ThemePreferencesStorage,
): AppFontFamilyPreferences {
  try {
    const raw = resolveStorage(storage).getItem(APP_FONT_FAMILY_PREFERENCES_KEY);
    if (!raw) return DEFAULT_APP_FONT_FAMILY_PREFERENCES;
    const parsed = appFontFamilyPreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return DEFAULT_APP_FONT_FAMILY_PREFERENCES;
    return parsed.data;
  } catch {
    return DEFAULT_APP_FONT_FAMILY_PREFERENCES;
  }
}

/** Returns false when persistence failed so the caller can report it honestly. */
export function saveAppFontFamilyId(
  fontFamilyId: AppFontFamilyId,
  storage?: ThemePreferencesStorage,
): boolean {
  try {
    const parsed = appFontFamilyPreferencesSchema.parse({
      version: 1,
      fontFamilyId,
    });
    resolveStorage(storage).setItem(
      APP_FONT_FAMILY_PREFERENCES_KEY,
      JSON.stringify(parsed),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Applies the preset to the document root. `system` removes the override
 * property entirely instead of writing an empty string, so theme/profile CSS
 * keeps its own fallback stacks.
 */
export function applyAppFontFamily(fontFamilyId: AppFontFamilyId): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const stack = appFontFamilyStack(fontFamilyId);
  if (stack === null) {
    root.style.removeProperty(APP_FONT_FAMILY_CSS_VAR);
    return;
  }
  root.style.setProperty(APP_FONT_FAMILY_CSS_VAR, stack);
}