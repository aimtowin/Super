// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AssetInlineRenameField } from "../../src/renderer/AssetInlineRenameField";

describe("AssetInlineRenameField selection", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    root = undefined;
    container?.remove();
    container = undefined;
  });

  async function render(value: string, extensionLength: number) {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        createElement(AssetInlineRenameField, {
          ariaLabel: "重命名",
          disabled: false,
          error: null,
          extensionLength,
          onCancel: vi.fn(),
          onChange: vi.fn(),
          onCommit: vi.fn(),
          value,
        }),
      );
    });
    return container.querySelector<HTMLInputElement>("input")!;
  }

  it("selects only the base name, excluding the extension and its dot", async () => {
    const input = await render("shot_0102.png", ".png".length);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("shot_0102".length);
    expect(input.value.slice(input.selectionStart!, input.selectionEnd!)).toBe(
      "shot_0102",
    );
  });

  it("keeps the leading-dot name as the full selection", async () => {
    const input = await render(".gitkeep", 0);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(".gitkeep".length);
  });

  it("excludes only the last extension segment for multi-dot names", async () => {
    const input = await render("asset.v2.final.webp", ".webp".length);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("asset.v2.final".length);
  });

  it("selects the whole name when there is no extension", async () => {
    const input = await render("README", 0);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("README".length);
  });

  it("does not overwrite a user-adjusted selection on re-render", async () => {
    const input = await render("shot_0102.png", ".png".length);
    input.setSelectionRange(2, 4);
    await act(async () => {
      root?.render(
        createElement(AssetInlineRenameField, {
          ariaLabel: "重命名",
          disabled: false,
          error: null,
          extensionLength: ".png".length,
          onCancel: vi.fn(),
          onChange: vi.fn(),
          onCommit: vi.fn(),
          value: "shot_0102.png",
        }),
      );
    });
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(4);
  });
});