// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clampViewerThumbScroll,
  VIEWER_THUMB_SCROLL_MARGIN,
  ViewerThumbnailStrip,
  viewerThumbScrollDelta,
  type ViewerThumbnailItem,
} from '../../src/renderer/ViewerThumbnailStrip';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ITEM_COUNT = 12;
const ITEM_WIDTH = 84;
/** 缩略图之间的间距（styles.css: gap 6px + padding 6px）。 */
const ITEM_STEP = 90;
const STRIP_LEFT = 100;
const STRIP_WIDTH = 200;

type StripMetrics = {
  clientWidth: number;
  scrollWidth: number;
  scrollLeft: number;
};

function makeRect(left: number, width: number): DOMRect {
  return {
    bottom: 54,
    height: 54,
    left,
    right: left + width,
    top: 0,
    width,
    x: left,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function makeItems(count = ITEM_COUNT): ViewerThumbnailItem[] {
  return Array.from({ length: count }, (_, index) => ({
    assetId: `asset-${index}`,
    displayName: `asset ${index}`,
    mediaType: 'image',
    thumbnailUrl: null,
  }));
}

const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;
const originalScrollIntoView = Element.prototype.scrollIntoView;

describe('viewer thumbnail strip minimal scrolling (2.5.4)', () => {
  let host: HTMLDivElement;
  let root: Root;
  let stripRect: DOMRect;
  let buttonRects: Map<string, DOMRect>;
  let scrollIntoViewSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    stripRect = makeRect(STRIP_LEFT, STRIP_WIDTH);
    buttonRects = new Map(
      Array.from({ length: ITEM_COUNT }, (_, index) => [
        `asset-${index}`,
        makeRect(STRIP_LEFT + 6 + index * ITEM_STEP, ITEM_WIDTH),
      ]),
    );
    scrollIntoViewSpy = vi.fn();
    Element.prototype.getBoundingClientRect = function fakeRect(
      this: Element,
    ): DOMRect {
      if (this.classList.contains('viewer-thumb-strip')) return stripRect;
      const assetId = this.getAttribute('data-asset-id');
      const rect = assetId === null ? undefined : buttonRects.get(assetId);
      return rect ?? originalGetBoundingClientRect.call(this);
    };
    Element.prototype.scrollIntoView =
      scrollIntoViewSpy as typeof Element.prototype.scrollIntoView;
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    Element.prototype.scrollIntoView = originalScrollIntoView;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function renderStrip(activeAssetId: string, onSelect: (id: string) => void = () => {}) {
    act(() => {
      root.render(
        <ViewerThumbnailStrip
          activeAssetId={activeAssetId}
          ariaLabel="thumbnails"
          items={makeItems()}
          onSelect={onSelect}
        />,
      );
    });
  }

  function stubMetrics(metrics: StripMetrics) {
    const strip = host.querySelector<HTMLDivElement>('.viewer-thumb-strip');
    if (!strip) throw new Error('viewer thumbnail strip not rendered');
    Object.defineProperties(strip, {
      clientWidth: { configurable: true, get: () => metrics.clientWidth },
      scrollWidth: { configurable: true, get: () => metrics.scrollWidth },
      scrollLeft: {
        configurable: true,
        get: () => metrics.scrollLeft,
        set: (value: number) => {
          metrics.scrollLeft = value;
        },
      },
    });
    const scrollTo = vi.fn();
    Object.defineProperty(strip, 'scrollTo', {
      configurable: true,
      value: scrollTo,
    });
    return scrollTo;
  }

  it('only needs the nearest-edge distance, never a centered scroll', () => {
    expect(VIEWER_THUMB_SCROLL_MARGIN).toBe(8);
    // 可视区 = [108, 292]（容器左 100、宽 200、左右各 8px 边距）。
    expect(viewerThumbScrollDelta(120, 204, 100, 200)).toBe(0);
    expect(viewerThumbScrollDelta(108, 292, 100, 200)).toBe(0);
    // 右侧超出：只补超出右边缘的 42px，而不是把当前项居中。
    expect(viewerThumbScrollDelta(250, 334, 100, 200)).toBe(42);
    // 左侧超出：只补超出左边缘的 48px，方向为负。
    expect(viewerThumbScrollDelta(60, 144, 100, 200)).toBe(-48);
    // 8px 边距是可见性判定的一部分。
    expect(viewerThumbScrollDelta(107, 291, 100, 200)).toBeCloseTo(-1);
    expect(viewerThumbScrollDelta(108.5, 291.5, 100, 200)).toBe(0);
    // 位移永远夹在轨道自身可滚动区间内。
    expect(clampViewerThumbScroll(0, 1200, 200, -48)).toBe(0);
    expect(clampViewerThumbScroll(1010, 1200, 200, 48)).toBe(1000);
    expect(clampViewerThumbScroll(120, 1200, 200, 42)).toBe(162);
  });

  it('does not scroll when the active thumbnail is already fully visible with the margin', () => {
    renderStrip('asset-0');
    const scrollTo = stubMetrics({ clientWidth: STRIP_WIDTH, scrollWidth: 1200, scrollLeft: 0 });

    // asset-1 = [196, 280]，完整落在 [108, 292] 内。
    renderStrip('asset-1');

    expect(scrollTo).not.toHaveBeenCalled();
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
  });

  it('scrolls only to the nearest right edge when the active thumbnail is clipped', () => {
    renderStrip('asset-0');
    const scrollTo = stubMetrics({ clientWidth: STRIP_WIDTH, scrollWidth: 1200, scrollLeft: 0 });

    // asset-3 = [376, 460]：右边缘超出 168px，目标 = scrollLeft + 168。
    renderStrip('asset-3');

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ behavior: 'smooth', left: 168 });
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
  });

  it('scrolls back to the nearest left edge using the current scrollLeft', () => {
    renderStrip('asset-0');
    const metrics: StripMetrics = { clientWidth: STRIP_WIDTH, scrollWidth: 1200, scrollLeft: 400 };
    const scrollTo = stubMetrics(metrics);
    // 轨道已向右滚动：激活项视口位置被推到左边。视口 [108, 292] 只补 88px。
    buttonRects.set('asset-5', makeRect(20, ITEM_WIDTH));
    renderStrip('asset-5');

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ behavior: 'smooth', left: 312 });

    // 快速连续切换：读取动画进行中的 scrollLeft 重新计算，不排队叠加。
    metrics.scrollLeft = 120;
    buttonRects.set('asset-6', makeRect(20, ITEM_WIDTH));
    renderStrip('asset-6');

    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo).toHaveBeenLastCalledWith({ behavior: 'smooth', left: 32 });
  });

  it('never scrolls on a plain click; selection is delegated upward', () => {
    renderStrip('asset-0');
    const onSelect = vi.fn((assetId: string) => {
      // 模拟 App：点击后仅切换选中资产，滚动由下一次 activeAssetId 渲染触发。
      expect(assetId).toBe('asset-11');
    });
    const scrollTo = stubMetrics({ clientWidth: STRIP_WIDTH, scrollWidth: 1200, scrollLeft: 0 });
    renderStrip('asset-0', onSelect);

    const last = host.querySelector<HTMLButtonElement>('[data-asset-id="asset-11"]');
    act(() => last?.click());

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
  });

  it('honours prefers-reduced-motion by using instant scrolling', () => {
    vi.stubGlobal(
      'matchMedia',
      (query: string) =>
        ({
          addEventListener: () => {},
          addListener: () => {},
          dispatchEvent: () => false,
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          removeEventListener: () => {},
          removeListener: () => {},
        }) as unknown as MediaQueryList,
    );
    renderStrip('asset-0');
    const scrollTo = stubMetrics({ clientWidth: STRIP_WIDTH, scrollWidth: 1200, scrollLeft: 0 });

    renderStrip('asset-3');

    expect(scrollTo).toHaveBeenLastCalledWith({ behavior: 'auto', left: 168 });
  });

  it('re-checks after the strip width changes without starting a scroll loop', () => {
    const resizeCallbacks: Array<() => void> = [];
    class FakeResizeObserver {
      constructor(callback: () => void) {
        resizeCallbacks.push(callback);
      }
      disconnect() {}
      observe() {}
      unobserve() {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);

    renderStrip('asset-0');
    const scrollTo = stubMetrics({ clientWidth: STRIP_WIDTH, scrollWidth: 1200, scrollLeft: 0 });
    expect(resizeCallbacks.length).toBeGreaterThan(0);

    // 缩略图生成 / 轨道变窄后，当前项被挤出可视区：尺寸回调补一次最小滚动。
    buttonRects.set('asset-0', makeRect(500, ITEM_WIDTH));
    act(() => resizeCallbacks.forEach((callback) => callback()));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ behavior: 'smooth', left: 292 });

    // 当前项已完整可见时，再次触发尺寸回调不应继续滚动。
    buttonRects.set('asset-0', makeRect(150, ITEM_WIDTH));
    act(() => resizeCallbacks.forEach((callback) => callback()));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});