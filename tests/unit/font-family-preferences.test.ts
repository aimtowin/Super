// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

import {
  APP_FONT_FAMILY_CSS_VAR,
  APP_FONT_FAMILY_IDS,
  APP_FONT_FAMILY_PREFERENCES_KEY,
  DEFAULT_APP_FONT_FAMILY_ID,
  DEFAULT_APP_FONT_FAMILY_PREFERENCES,
  appFontFamilyLabelKey,
  appFontFamilyStack,
  applyAppFontFamily,
  loadAppFontFamilyPreferences,
  saveAppFontFamilyId,
  type AppFontFamilyId,
} from "../../src/renderer/theme/font-family-preferences";
import type { ThemePreferencesStorage } from "../../src/renderer/theme/theme-preferences";

class MemoryStorage implements ThemePreferencesStorage {
  private readonly items = new Map<string, string>();
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
  set(key: string, value: string): void {
    this.items.set(key, value);
  }
}

describe("app font family preferences", () => {
  it("defaults to Noto Sans SC for a first-run / empty storage install", () => {
    expect(loadAppFontFamilyPreferences(new MemoryStorage())).toEqual(
      DEFAULT_APP_FONT_FAMILY_PREFERENCES,
    );
    expect(DEFAULT_APP_FONT_FAMILY_PREFERENCES.fontFamilyId).toBe("noto-sans-sc");
    expect(DEFAULT_APP_FONT_FAMILY_ID).toBe("noto-sans-sc");
    // The default is a real override, not a no-op: the first frame must apply
    // the Noto stack (main.tsx applies this preset before React mounts).
    expect(appFontFamilyStack(DEFAULT_APP_FONT_FAMILY_ID)).toContain(
      '"Noto Sans SC Variable"',
    );
    expect(appFontFamilyStack("system")).toBeNull();
  });

  it("keeps a saved font preference ahead of the new default", () => {
    for (const id of APP_FONT_FAMILY_IDS) {
      const storage = new MemoryStorage();
      expect(saveAppFontFamilyId(id, storage)).toBe(true);
      expect(loadAppFontFamilyPreferences(storage).fontFamilyId).toBe(id);
    }

    // A 2.5.4-era record that persisted the old `system` default still wins.
    const legacy = new MemoryStorage();
    legacy.set(
      APP_FONT_FAMILY_PREFERENCES_KEY,
      JSON.stringify({ version: 1, fontFamilyId: "system" }),
    );
    expect(loadAppFontFamilyPreferences(legacy).fontFamilyId).toBe("system");
  });

  it.each([
    ["corrupt json", "{"],
    ["unknown font", JSON.stringify({ version: 1, fontFamilyId: "comic-sans" })],
    ["unknown version", JSON.stringify({ version: 2, fontFamilyId: "system" })],
    ["missing field", JSON.stringify({ version: 1 })],
  ])("falls back to defaults for %s", (_label, raw) => {
    const storage = new MemoryStorage();
    storage.set(APP_FONT_FAMILY_PREFERENCES_KEY, raw);
    expect(loadAppFontFamilyPreferences(storage)).toEqual(
      DEFAULT_APP_FONT_FAMILY_PREFERENCES,
    );
  });

  it("round-trips every advertised preset", () => {
    for (const id of APP_FONT_FAMILY_IDS) {
      const storage = new MemoryStorage();
      expect(saveAppFontFamilyId(id, storage)).toBe(true);
      expect(loadAppFontFamilyPreferences(storage).fontFamilyId).toBe(id);
    }
  });

  it("keeps a CJK fallback in every explicit stack", () => {
    for (const id of APP_FONT_FAMILY_IDS) {
      const stack = appFontFamilyStack(id);
      if (stack === null) continue;
      expect(stack).toMatch(/Microsoft YaHei|PingFang|Noto Sans|sans-serif/u);
      expect(stack).toMatch(/sans-serif$/u);
    }
    expect(appFontFamilyStack("microsoft-yahei-ui")).toContain(
      '"Microsoft YaHei UI"',
    );
    expect(appFontFamilyStack("noto-sans-sc")).toContain('"Noto Sans SC Variable"');
    expect(appFontFamilyStack("harmonyos-sans-sc")).toContain(
      '"HarmonyOS Sans SC"',
    );
  });

  it("maps every preset to a stable i18n key", () => {
    const keys = APP_FONT_FAMILY_IDS.map((id: AppFontFamilyId) =>
      appFontFamilyLabelKey(id),
    );
    expect(new Set(keys).size).toBe(APP_FONT_FAMILY_IDS.length);
    for (const key of keys) expect(key.startsWith("settings.appFontFamily")).toBe(true);
  });
});

describe("global font CSS wiring", () => {
  it("routes the root UI stack through --app-font-family exactly once", () => {
    const css = readFileSync(
      path.resolve(process.cwd(), "src/renderer/styles.css"),
      "utf8",
    );
    expect(css).toContain(
      "--font-ui: var(--app-font-family, var(--font-ui-system))",
    );
    // Windows 覆盖块只能替换平台基栈，不能再次写字面量 --font-ui，否则用户
    // 预设会被高特异性规则静默盖掉（2.5.1 的真实缺陷）。
    const windowsBlock = css.slice(
      css.indexOf(':root[data-platform="windows"]'),
      css.indexOf("}", css.indexOf(':root[data-platform="windows"]')),
    );
    expect(windowsBlock).toContain("--font-ui-system:");
    expect(windowsBlock).not.toMatch(/--font-ui:\s*"/u);
    expect(windowsBlock).toContain("--font-ui-unified: var(--font-ui)");
  });

  it("keeps the legacy ui-font-family token as an alias, not a second stack", () => {
    const tokens = readFileSync(
      path.resolve(process.cwd(), "src/renderer/ui/tokens.css"),
      "utf8",
    );
    const declarations = tokens.match(/--ui-font-family:\s*var\(/gu) ?? [];
    expect(declarations.length).toBeGreaterThan(0);
    expect(tokens).not.toContain('--ui-font-family: var(\n    --app-font-family');
  });
});

describe("applyAppFontFamily", () => {
  beforeEach(() => {
    document.documentElement.style.removeProperty(APP_FONT_FAMILY_CSS_VAR);
  });

  it("writes the chosen stack and removes the override for system", () => {
    applyAppFontFamily("harmonyos-sans-sc");
    expect(
      document.documentElement.style.getPropertyValue(APP_FONT_FAMILY_CSS_VAR),
    ).toContain("HarmonyOS Sans SC");

    applyAppFontFamily("system");
    expect(
      document.documentElement.style.getPropertyValue(APP_FONT_FAMILY_CSS_VAR),
    ).toBe("");
  });
});