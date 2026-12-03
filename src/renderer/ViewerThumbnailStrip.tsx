import { useEffect, useRef, type ReactNode } from "react";

export interface ViewerThumbnailItem {
  readonly assetId: string;
  readonly displayName: string;
  /** super:// 缩略图地址；缩略图尚未生成时为 null（显示占位）。 */
  readonly thumbnailUrl: string | null;
  readonly mediaType: string;
}

export interface ViewerThumbnailStripProps {
  items: readonly ViewerThumbnailItem[];
  activeAssetId: string;
  onSelect: (assetId: string) => void;
  ariaLabel: string;
}

/** 激活项与轨道可视边缘之间要求保留的最小边距（px）。 */
export const VIEWER_THUMB_SCROLL_MARGIN = 8;

/**
 * 计算让激活缩略图完整可见所需的最小 scrollLeft 位移。
 *
 * `0` 表示激活项已完整可见（含 `margin` 边距），调用方不应滚动；负值表示需要
 * 向左回滚，正值表示需要向右推进。只朝最近的一侧边缘滚动，不做居中，因此从
 * 任意距离切换时位移最小，左右两个方向的动效距离与观感对称。
 *
 * @param activeLeft 激活缩略图相对视口的左边缘
 * @param activeRight 激活缩略图相对视口的右边缘
 * @param contentLeft 轨道可视内容区的左边缘（已排除边框）
 * @param clientWidth 轨道可视内容区宽度（含 padding，不含边框与滚动条）
 * @param margin 激活项与边缘之间要求的最小可见边距
 */
export function viewerThumbScrollDelta(
  activeLeft: number,
  activeRight: number,
  contentLeft: number,
  clientWidth: number,
  margin = VIEWER_THUMB_SCROLL_MARGIN,
): number {
  const viewLeft = contentLeft + margin;
  const viewRight = contentLeft + clientWidth - margin;
  if (activeLeft < viewLeft) return activeLeft - viewLeft;
  if (activeRight > viewRight) return activeRight - viewRight;
  return 0;
}

/** 把位移夹到轨道自身可滚动的区间，避免越界后出现“空滚动”。 */
export function clampViewerThumbScroll(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
  delta: number,
): number {
  const max = Math.max(0, scrollWidth - clientWidth);
  return Math.min(Math.max(0, scrollLeft + delta), max);
}

function prefersReducedMotion(): boolean {
  return (
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function stripScrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? "auto" : "smooth";
}

/**
 * 只滚动 `.viewer-thumb-strip` 容器自身，让激活项完整可见。
 *
 * 2.5.4 修复：旧实现调用 `active.scrollIntoView({ inline: "center" })`，既会
 * 连带滚动页面祖先元素，又总是把当前项居中，导致点击任意距离的缩略图后轨道
 * 大幅滚动、动效失控且左右不对称。这里改为测量激活项与容器的相对位置：
 * 完整可见（含 {@link VIEWER_THUMB_SCROLL_MARGIN} 边距）时完全不滚动；否则
 * 只滚动到最近的边缘（不做居中），使位移最小且方向对称。
 *
 * 目标基于调用瞬间的 `scrollLeft` 计算并直接 `scrollTo`，因此快速连续切换时
 * 新的平滑滚动会覆盖进行中的滚动，不会在浏览器里排队叠加。
 */
export function scrollActiveThumbIntoStrip(
  container: HTMLElement,
  active: HTMLElement,
  behavior: ScrollBehavior,
): void {
  // 轨道尚未布局（隐藏、宽度为 0）时没有可滚动的可视区，交给尺寸回调处理。
  if (container.clientWidth <= 0) return;
  const containerRect = container.getBoundingClientRect();
  const activeRect = active.getBoundingClientRect();
  const delta = viewerThumbScrollDelta(
    activeRect.left,
    activeRect.right,
    containerRect.left + container.clientLeft,
    container.clientWidth,
  );
  if (delta === 0) return;
  const left = clampViewerThumbScroll(
    container.scrollLeft,
    container.scrollWidth,
    container.clientWidth,
    delta,
  );
  if (left === container.scrollLeft) return;
  container.scrollTo({ behavior, left });
}

/**
 * 主窗口图片 / 视频 / 图像序列查看器底部的单行缩略图轨道（2.5.1 阶段 6）。
 *
 * 顺序完全复用查看器前后切换所用的当前浏览结果（搜索、筛选、排序后的可见
 * 资产），不额外查询资源库。图片使用现有缩略图产物，未生成时保留占位；
 * `loading="lazy"` 与 `content-visibility` 避免一次性解码全部缩略图。点击或
 * 键盘激活等同于查看器切换到该资产，当前项以最小位移滚入可视区（2.5.4）。
 */
export function ViewerThumbnailStrip({
  items,
  activeAssetId,
  onSelect,
  ariaLabel,
}: ViewerThumbnailStripProps): ReactNode {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const itemCount = items.length;

  // 切换资产（含快速连续切换）时按当前 scrollLeft 重新计算目标：激活项已完整
  // 可见就完全不动，否则只补最小的边缘位移。
  useEffect(() => {
    const container = scrollRef.current;
    const active = activeRef.current;
    if (!container || !active) return;
    scrollActiveThumbIntoStrip(container, active, stripScrollBehavior());
  }, [activeAssetId, itemCount]);

  // 缩略图生成 / 窗口尺寸变化会改变轨道宽度：宽度稳定后重新校准一次，让
  // 当前项仍完整可见。滚动本身不改变轨道尺寸，因此不会形成新的滚动循环。
  useEffect(() => {
    const container = scrollRef.current;
    const observerConstructor = globalThis.ResizeObserver;
    if (!container || itemCount === 0 || typeof observerConstructor !== "function") {
      return;
    }
    const observer = new observerConstructor(() => {
      const active = activeRef.current;
      if (!active) return;
      scrollActiveThumbIntoStrip(container, active, stripScrollBehavior());
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [itemCount]);

  if (itemCount === 0) return null;

  return (
    <div
      aria-label={ariaLabel}
      className="viewer-thumb-strip preview-chrome-fade"
      ref={scrollRef}
      role="list"
    >
      {items.map((item) => {
        const active = item.assetId === activeAssetId;
        return (
          <button
            aria-current={active ? "true" : undefined}
            aria-label={item.displayName}
            className={`viewer-thumb${active ? " is-active" : ""}${item.thumbnailUrl === null ? " is-placeholder" : ""}`}
            data-asset-id={item.assetId}
            key={item.assetId}
            onClick={() => onSelect(item.assetId)}
            ref={active ? activeRef : undefined}
            role="listitem"
            tabIndex={active ? 0 : -1}
            title={item.displayName}
            type="button"
          >
            {item.thumbnailUrl === null ? (
              <span aria-hidden="true" className="viewer-thumb-placeholder">
                {item.mediaType === "video" ? "▶" : ""}
              </span>
            ) : (
              <img
                alt=""
                aria-hidden="true"
                decoding="async"
                draggable={false}
                loading="lazy"
                src={item.thumbnailUrl}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}