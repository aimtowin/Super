import { describe, expect, test } from "vitest";

import {
  computeDefaultMainWindowBounds,
  DEFAULT_WINDOW_HEIGHT_RATIO,
  DEFAULT_WINDOW_WIDTH_RATIO,
  MIN_MAIN_WINDOW_HEIGHT,
  MIN_MAIN_WINDOW_WIDTH,
  parseWorkAreaOverride,
} from "../../src/main/window-default-bounds";

describe("主窗口默认尺寸自适应（2.5.7）", () => {
  test("1440×900 工作区：92% × 90% 且居中", () => {
    const bounds = computeDefaultMainWindowBounds({
      x: 0,
      y: 0,
      width: 1440,
      height: 900,
    });
    expect(bounds).toEqual({
      x: Math.floor((1440 - Math.round(1440 * 0.92)) / 2),
      y: Math.floor((900 - Math.round(900 * 0.9)) / 2),
      width: 1325,
      height: 810,
    });
  });

  test("1920×1080 工作区：同样比例且居中", () => {
    const bounds = computeDefaultMainWindowBounds({
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
    });
    expect(bounds.width).toBe(Math.round(1920 * DEFAULT_WINDOW_WIDTH_RATIO));
    expect(bounds.height).toBe(Math.round(1080 * DEFAULT_WINDOW_HEIGHT_RATIO));
    expect(bounds.x).toBe(Math.floor((1920 - bounds.width) / 2));
    expect(bounds.y).toBe(Math.floor((1080 - bounds.height) / 2));
  });

  test("高 DPI 缩放后的工作区（1245×725）：不低于最小尺寸且不越界", () => {
    const workArea = { x: 0, y: 0, width: 1245, height: 725 };
    const bounds = computeDefaultMainWindowBounds(workArea);
    expect(bounds.width).toBeGreaterThanOrEqual(MIN_MAIN_WINDOW_WIDTH);
    expect(bounds.height).toBeGreaterThanOrEqual(MIN_MAIN_WINDOW_HEIGHT);
    expect(bounds.width).toBeLessThanOrEqual(workArea.width);
    expect(bounds.height).toBeLessThanOrEqual(workArea.height);
  });

  test("工作区比最小尺寸还小时以工作区为上限（不越界）", () => {
    const bounds = computeDefaultMainWindowBounds({
      x: 0,
      y: 0,
      width: 900,
      height: 560,
    });
    expect(bounds).toEqual({ x: 0, y: 0, width: 900, height: 560 });
  });

  test("任务栏位于顶部/左侧时保持工作区原点（负坐标副屏同样成立）", () => {
    const bounds = computeDefaultMainWindowBounds({
      x: -1920,
      y: 32,
      width: 1920,
      height: 1048,
    });
    expect(bounds.x).toBeGreaterThanOrEqual(-1920);
    expect(bounds.y).toBeGreaterThanOrEqual(32);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(1080);
  });

  test("非有限/零尺寸工作区不会产生 NaN", () => {
    const bounds = computeDefaultMainWindowBounds({
      x: Number.NaN,
      y: 0,
      width: 0,
      height: 0,
    });
    expect(Number.isFinite(bounds.x)).toBe(true);
    expect(bounds.width).toBe(1);
    expect(bounds.height).toBe(1);
  });

  test("SUPER_WINDOW_WORK_AREA 覆盖只接受合法 WxH", () => {
    expect(parseWorkAreaOverride("1440x900")).toEqual({
      x: 0,
      y: 0,
      width: 1440,
      height: 900,
      source: "override",
    });
    expect(parseWorkAreaOverride(undefined)).toBeUndefined();
    expect(parseWorkAreaOverride("1440")).toBeUndefined();
    expect(parseWorkAreaOverride("abc x def")).toBeUndefined();
    expect(parseWorkAreaOverride("200x100")).toBeUndefined();
  });
});