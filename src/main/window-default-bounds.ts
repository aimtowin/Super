/**
 * 主窗口默认尺寸（2.5.7）。
 *
 * 需求：默认窗口按主显示器工作区自适应（约 92% 宽 × 90% 高），保留合理最小
 * 尺寸、绝不超出工作区；已有用户保存的 bounds 仍优先（由 window-state 决定）。
 *
 * 纯计算，不 import electron，便于单测覆盖 1440×900 / 1920×1080 / 高 DPI 比例 /
 * 小于最小尺寸的极端工作区。
 */

export interface RectLike {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** 默认占工作区的比例（2.5.7 需求：约 92% 宽、90% 高）。 */
export const DEFAULT_WINDOW_WIDTH_RATIO = 0.92;
export const DEFAULT_WINDOW_HEIGHT_RATIO = 0.9;
/** 与窗口状态恢复保持一致的最小可用尺寸（Ribbon 需要完整显示三个页签）。 */
export const MIN_MAIN_WINDOW_WIDTH = 1040;
export const MIN_MAIN_WINDOW_HEIGHT = 680;

export interface DefaultWindowLimits {
  readonly minWidth?: number;
  readonly minHeight?: number;
  readonly widthRatio?: number;
  readonly heightRatio?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function positiveInteger(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : fallback;
}

/**
 * 计算主窗口的默认 bounds（居中于工作区）。
 *
 * - 尺寸 = 工作区 × 比例，并 clamp 到 [min(minSize, 工作区), 工作区]；
 *   极端小工作区（比最小尺寸还小）时以工作区为上限，保证不越界。
 * - `x/y` 始终落在工作区内（工作区可能带负坐标，多显示器/副屏也成立）。
 */
export function computeDefaultMainWindowBounds(
  workArea: RectLike,
  limits: DefaultWindowLimits = {},
): RectLike {
  const areaWidth = positiveInteger(workArea.width, 1);
  const areaHeight = positiveInteger(workArea.height, 1);
  const minWidth = Math.max(1, Math.round(limits.minWidth ?? MIN_MAIN_WINDOW_WIDTH));
  const minHeight = Math.max(1, Math.round(limits.minHeight ?? MIN_MAIN_WINDOW_HEIGHT));
  const widthRatio = limits.widthRatio ?? DEFAULT_WINDOW_WIDTH_RATIO;
  const heightRatio = limits.heightRatio ?? DEFAULT_WINDOW_HEIGHT_RATIO;

  const lowerWidth = Math.min(minWidth, areaWidth);
  const lowerHeight = Math.min(minHeight, areaHeight);
  const width = clamp(Math.round(areaWidth * widthRatio), lowerWidth, areaWidth);
  const height = clamp(Math.round(areaHeight * heightRatio), lowerHeight, areaHeight);

  const baseX = Number.isFinite(workArea.x) ? Math.round(workArea.x) : 0;
  const baseY = Number.isFinite(workArea.y) ? Math.round(workArea.y) : 0;

  return {
    x: baseX + Math.floor((areaWidth - width) / 2),
    y: baseY + Math.floor((areaHeight - height) / 2),
    width,
    height,
  };
}

export interface WorkAreaOverride extends RectLike {
  readonly source: "override";
}

/**
 * 解析 `SUPER_WINDOW_WORK_AREA=1440x900`（仅用于开发/隔离 E2E 复现不同工作区）。
 *
 * 未设置或格式非法时返回 undefined，生产默认仍读真实主显示器工作区。
 */
export function parseWorkAreaOverride(
  raw: string | undefined,
): WorkAreaOverride | undefined {
  if (raw === undefined) return undefined;
  const match = /^(\d{3,5})x(\d{3,5})$/u.exec(raw.trim());
  if (match === null) return undefined;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height)) return undefined;
  if (width < 320 || height < 220 || width > 16_384 || height > 16_384) {
    return undefined;
  }
  return { x: 0, y: 0, width, height, source: "override" };
}