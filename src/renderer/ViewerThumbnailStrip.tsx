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

/**
 * 主窗口图片 / 视频 / 图像序列查看器底部的单行缩略图轨道（2.5.1 阶段 6）。
 *
 * 顺序完全复用查看器前后切换所用的当前浏览结果（搜索、筛选、排序后的可见
 * 资产），不额外查询资源库。图片使用现有缩略图产物，未生成时保留占位；
 * `loading="lazy"` 与 `content-visibility` 避免一次性解码全部缩略图。点击或
 * 键盘激活等同于查看器切换到该资产，当前项自动滚入可视区。
 */
export function ViewerThumbnailStrip({
  items,
  activeAssetId,
  onSelect,
  ariaLabel,
}: ViewerThumbnailStripProps): ReactNode {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const active = activeRef.current;
    const container = scrollRef.current;
    if (!active || !container) return;
    const reduceMotion =
      typeof globalThis.matchMedia === "function" &&
      globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
    active.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activeAssetId]);

  if (items.length === 0) return null;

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