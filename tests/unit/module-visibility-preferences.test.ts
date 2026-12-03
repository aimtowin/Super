// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_MODULE_VISIBILITY_PREFERENCES,
  MODULE_VISIBILITY_PREF_KEY,
  isLeftPaneNeeded,
  isRightPaneNeeded,
  loadModuleVisibilityPreferences,
  saveModuleVisibilityPreferences,
  withModuleVisible,
  type ModuleVisibilityStorage,
} from "../../src/renderer/module-visibility-preferences";
import { useModuleVisibility } from "../../src/renderer/use-module-visibility";

class MemoryStorage implements ModuleVisibilityStorage {
  private readonly items = new Map<string, string>();
  writes = 0;
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.writes += 1;
    this.items.set(key, value);
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
  raw(key: string): string | null {
    return this.items.get(key) ?? null;
  }
}

class FailingStorage implements ModuleVisibilityStorage {
  getItem(): string | null {
    return null;
  }
  setItem(): void {
    throw new Error("quota exceeded");
  }
  removeItem(): void {
    // no-op
  }
}

describe("module visibility preferences", () => {
  it("defaults every module to visible when storage is empty", () => {
    const storage = new MemoryStorage();
    expect(loadModuleVisibilityPreferences(storage)).toEqual(
      DEFAULT_MODULE_VISIBILITY_PREFERENCES,
    );
    expect(DEFAULT_MODULE_VISIBILITY_PREFERENCES).toEqual({
      version: 1,
      directoryTree: true,
      collections: true,
      inspector: true,
    });
    expect(storage.writes).toBe(0);
  });

  it.each([
    ["corrupted json", "{not json"],
    ["unknown version", JSON.stringify({ version: 2, directoryTree: false, collections: false, inspector: false })],
    ["missing module", JSON.stringify({ version: 1, directoryTree: false })],
    ["wrong type", JSON.stringify({ version: 1, directoryTree: "no", collections: true, inspector: true })],
    ["array payload", JSON.stringify([])],
  ])("falls back to all-visible for %s", (_label, raw) => {
    const storage = new MemoryStorage();
    storage.setItem(MODULE_VISIBILITY_PREF_KEY, raw);
    expect(loadModuleVisibilityPreferences(storage)).toEqual(
      DEFAULT_MODULE_VISIBILITY_PREFERENCES,
    );
  });

  it("round-trips saved visibility and reports write success", () => {
    const storage = new MemoryStorage();
    const next = {
      version: 1 as const,
      directoryTree: false,
      collections: true,
      inspector: false,
    };
    expect(saveModuleVisibilityPreferences(next, storage)).toBe(true);
    expect(loadModuleVisibilityPreferences(storage)).toEqual(next);
  });

  it("returns false instead of throwing when the storage write fails", () => {
    expect(
      saveModuleVisibilityPreferences(
        DEFAULT_MODULE_VISIBILITY_PREFERENCES,
        new FailingStorage(),
      ),
    ).toBe(false);
  });

  it("toggles one module without touching the others", () => {
    const hiddenTree = withModuleVisible(
      DEFAULT_MODULE_VISIBILITY_PREFERENCES,
      "directoryTree",
      false,
    );
    expect(hiddenTree).toEqual({
      version: 1,
      directoryTree: false,
      collections: true,
      inspector: true,
    });
    expect(
      withModuleVisible(hiddenTree, "inspector", false).collections,
    ).toBe(true);
  });

  it("keeps the left pane only while the tree or the collections are visible", () => {
    const base = DEFAULT_MODULE_VISIBILITY_PREFERENCES;
    expect(isLeftPaneNeeded(base)).toBe(true);
    expect(
      isLeftPaneNeeded(withModuleVisible(base, "directoryTree", false)),
    ).toBe(true);
    expect(
      isLeftPaneNeeded({
        ...withModuleVisible(base, "directoryTree", false),
        collections: false,
      }),
    ).toBe(false);
    expect(isRightPaneNeeded(withModuleVisible(base, "inspector", false))).toBe(
      false,
    );
  });
});

describe("useModuleVisibility", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    root = undefined;
    container?.remove();
    container = undefined;
  });

  it("persists a toggle and restores it on the next mount", async () => {
    const storage = new MemoryStorage();
    const observed: boolean[] = [];
    function Probe() {
      const { visibility: current, toggleModule } = useModuleVisibility({
        storage,
      });
      observed.push(current.collections);
      return createElement(
        "button",
        { onClick: () => toggleModule("collections") },
        String(current.collections),
      );
    }
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root?.render(createElement(Probe)));
    expect(observed.at(-1)).toBe(true);
    await act(async () => {
      container!.querySelector("button")?.click();
    });
    expect(observed.at(-1)).toBe(false);
    expect(loadModuleVisibilityPreferences(storage).collections).toBe(false);

    // Remount with the same storage: the preference survives.
    await act(async () => root?.unmount());
    root = createRoot(container);
    await act(async () => root?.render(createElement(Probe)));
    expect(observed.at(-1)).toBe(false);
  });

  it("reports persistence failures without dropping the in-session change", async () => {
    const onPersistError = vi.fn();
    const observed: boolean[] = [];
    function Probe() {
      const { visibility: current, toggleModule } = useModuleVisibility({
        storage: new FailingStorage(),
        onPersistError,
      });
      observed.push(current.inspector);
      return createElement(
        "button",
        { onClick: () => toggleModule("inspector") },
        String(current.inspector),
      );
    }
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root?.render(createElement(Probe)));
    await act(async () => {
      container!.querySelector("button")?.click();
    });
    expect(observed.at(-1)).toBe(false);
    expect(onPersistError).toHaveBeenCalled();
  });
});