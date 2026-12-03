import { describe, expect, it } from "vitest";

import {
  DEFAULT_LIBRARY_INDEX_PREFERENCES,
  LIBRARY_INDEX_PREFERENCES_KEY,
  indexedLibraryName,
  loadLibraryIndexPreferences,
  orderRecentLibraries,
  saveLibraryIndexPreferences,
  withLibraryDisplayName,
  withLibraryOrder,
  withSyncTutorialSeen,
  withoutLibraryPath,
  type LibraryIndexPreferences,
  type LibraryIndexStorage,
} from "../../src/renderer/library-index-preferences";

class MemoryStorage implements LibraryIndexStorage {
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
}

class FailingStorage implements LibraryIndexStorage {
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

const entries = [
  { path: "C:\\libs\\b", name: "B" },
  { path: "C:\\libs\\a", name: "A" },
  { path: "C:\\libs\\c", name: "C" },
];

describe("library index preferences", () => {
  it("defaults to Main order with no overrides and no tutorial seen", () => {
    const storage = new MemoryStorage();
    expect(loadLibraryIndexPreferences(storage)).toEqual(
      DEFAULT_LIBRARY_INDEX_PREFERENCES,
    );
    expect(storage.writes).toBe(0);
  });

  it.each([
    ["corrupt json", "{"],
    ["unknown version", JSON.stringify({ version: 2, order: [], displayNames: {} })],
    ["bad order type", JSON.stringify({ version: 1, order: "a" })],
    ["bad name value", JSON.stringify({ version: 1, order: [], displayNames: { a: 5 } })],
  ])("falls back to defaults for %s", (_label, raw) => {
    const storage = new MemoryStorage();
    storage.setItem(LIBRARY_INDEX_PREFERENCES_KEY, raw);
    expect(loadLibraryIndexPreferences(storage)).toEqual(
      DEFAULT_LIBRARY_INDEX_PREFERENCES,
    );
  });

  it("round-trips manual order, display names and tutorial flag", () => {
    const storage = new MemoryStorage();
    const withOrder = withLibraryOrder(DEFAULT_LIBRARY_INDEX_PREFERENCES, [
      "C:\\libs\\a",
      "C:\\libs\\b",
    ]);
    const withName = withLibraryDisplayName(withOrder, "C:\\libs\\b", "  别名 B  ");
    const withTutorial = withSyncTutorialSeen(withName, true);
    expect(saveLibraryIndexPreferences(withTutorial, storage)).toBe(true);

    const loaded = loadLibraryIndexPreferences(storage);
    expect(loaded.order).toEqual(["C:\\libs\\a", "C:\\libs\\b"]);
    expect(loaded.displayNames["C:\\libs\\b"]).toBe("别名 B");
    expect(loaded.syncTutorialSeen).toBe(true);
  });

  it("returns false instead of throwing when persistence fails", () => {
    expect(
      saveLibraryIndexPreferences(
        DEFAULT_LIBRARY_INDEX_PREFERENCES,
        new FailingStorage(),
      ),
    ).toBe(false);
  });

  it("deduplicates manual order and drops duplicate paths", () => {
    const prefs = withLibraryOrder(DEFAULT_LIBRARY_INDEX_PREFERENCES, [
      "C:\\libs\\b",
      "C:\\libs\\b",
      "C:\\libs\\a",
    ]);
    expect(prefs.order).toEqual(["C:\\libs\\b", "C:\\libs\\a"]);
  });

  it("orders known paths first and keeps unknown entries in Main order", () => {
    const ordered = orderRecentLibraries(entries, ["C:\\libs\\c", "C:\\libs\\b"]);
    expect(ordered.map((entry) => entry.path)).toEqual([
      "C:\\libs\\c",
      "C:\\libs\\b",
      "C:\\libs\\a",
    ]);
    expect(orderRecentLibraries(entries, [])).toEqual(entries);
  });

  it("uses the index label override and falls back to the recorded name", () => {
    const prefs = withLibraryDisplayName(
      DEFAULT_LIBRARY_INDEX_PREFERENCES,
      "C:\\libs\\a",
      "别名 A",
    );
    expect(indexedLibraryName(entries[1]!, prefs.displayNames)).toBe("别名 A");
    expect(indexedLibraryName(entries[0]!, prefs.displayNames)).toBe("B");
  });

  it("blank rename removes the override so the real name returns", () => {
    const named = withLibraryDisplayName(
      DEFAULT_LIBRARY_INDEX_PREFERENCES,
      "C:\\libs\\a",
      "别名 A",
    );
    const cleared = withLibraryDisplayName(named, "C:\\libs\\a", "   ");
    expect(cleared.displayNames["C:\\libs\\a"]).toBeUndefined();
    expect(indexedLibraryName(entries[1]!, cleared.displayNames)).toBe("A");
  });

  it("forgetting a library drops its order entry and display name", () => {
    const prefs: LibraryIndexPreferences = {
      version: 1,
      order: ["C:\\libs\\a", "C:\\libs\\b"],
      displayNames: { "C:\\libs\\a": "别名 A" },
      syncTutorialSeen: true,
    };
    const next = withoutLibraryPath(prefs, "C:\\libs\\a");
    expect(next.order).toEqual(["C:\\libs\\b"]);
    expect(next.displayNames["C:\\libs\\a"]).toBeUndefined();
    expect(next.syncTutorialSeen).toBe(true);
  });
});