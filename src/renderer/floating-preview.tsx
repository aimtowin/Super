import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import type { FloatingPreviewState } from "../shared/floating-preview";
import { LocaleProvider } from "./i18n";
import { PdfViewerSurface } from "./PdfViewerSurface";
import "./styles.css";
import "./floating-preview.css";

type FloatingPreviewWindow = Window & {
  superFloatingPreview?: {
    getState(): Promise<FloatingPreviewState>;
    close(): void;
  };
};

const RESET_ZOOM = { scale: 1, originX: 50, originY: 50, panX: 0, panY: 0 };

function FloatingPreviewApp() {
  const [state, setState] = useState<FloatingPreviewState | null>(null);
  const [failed, setFailed] = useState(false);
  const shellRef = useRef<HTMLElement | null>(null);
  const [zoom, setZoom] = useState(RESET_ZOOM);
  const dragRef = useRef<{ pointerId: number; x: number; y: number; panX: number; panY: number } | null>(null);

  useEffect(() => {
    let active = true;
    void (window as FloatingPreviewWindow).superFloatingPreview
      ?.getState()
      .then((next) => {
        if (!active) return;
        setZoom(RESET_ZOOM);
        setState(next);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      (window as FloatingPreviewWindow).superFloatingPreview?.close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // 2.5.8：悬浮小窗内滚轮按鼠标位置局部缩放图片/PDF；双击复位。
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();
      const rect = shell.getBoundingClientRect();
      const originX =
        rect.width > 0 ? ((event.clientX - rect.left) / rect.width) * 100 : 50;
      const originY =
        rect.height > 0 ? ((event.clientY - rect.top) / rect.height) * 100 : 50;
      setZoom((current) => {
        const factor = Math.exp(-event.deltaY * 0.0015);
        const nextScale = Math.min(8, Math.max(1, current.scale * factor));
        if (nextScale <= 1.001) return RESET_ZOOM;
        return { ...current, scale: nextScale, originX, originY };
      });
    };
    shell.addEventListener("wheel", onWheel, { passive: false });
    return () => shell.removeEventListener("wheel", onWheel);
  }, []);

  const close = () =>
    (window as FloatingPreviewWindow).superFloatingPreview?.close();
  const resetZoom = () => setZoom(RESET_ZOOM);
  const zoomPercent = Math.round(zoom.scale * 100);

  return (
    <main
      className="floating-preview-shell"
      onDoubleClick={resetZoom}
      ref={shellRef}
    >
      <div aria-hidden="true" className="floating-preview-drag-region" />
      <div className="floating-preview-actions">
        {zoom.scale > 1.01 ? (
          <button
            aria-label={"重置缩放（" + zoomPercent + "%）"}
            className="floating-preview-zoom-badge"
            onClick={resetZoom}
            title="点击重置缩放"
            type="button"
          >
            {zoomPercent}%
          </button>
        ) : null}
        <button aria-label="关闭悬浮预览" onClick={close} title="关闭" type="button">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m7 7 10 10M17 7 7 17" />
          </svg>
        </button>
      </div>
      <div
        className="floating-preview-zoom-layer"
        data-zoomed={zoom.scale > 1.01 ? "true" : "false"}
        onPointerDown={(event) => {
          if (event.button !== 0 || zoom.scale <= 1.01) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            panX: zoom.panX,
            panY: zoom.panY,
          };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag || drag.pointerId !== event.pointerId) return;
          setZoom((current) => ({
            ...current,
            panX: drag.panX + event.clientX - drag.x,
            panY: drag.panY + event.clientY - drag.y,
          }));
        }}
        onPointerUp={(event) => {
          if (dragRef.current?.pointerId !== event.pointerId) return;
          dragRef.current = null;
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        style={{
          transform:
            "translate3d(" + zoom.panX + "px, " + zoom.panY + "px, 0) scale(" + zoom.scale + ")",
          transformOrigin: zoom.originX + "% " + zoom.originY + "%",
        }}
      >
        {state?.mediaType === "image" ? (
          <img
            alt="悬浮图片预览"
            className="floating-preview-image"
            draggable={false}
            onError={() => setFailed(true)}
            src={state.sourceUrl}
          />
        ) : state?.mediaType === "pdf" ? (
          <div className="floating-preview-document">
            <PdfViewerSurface isFullscreen={false} sourceUrl={state.sourceUrl} />
          </div>
        ) : failed ? (
          <p className="floating-preview-status">预览暂时无法显示</p>
        ) : (
          <p aria-live="polite" className="floating-preview-status">正在打开预览…</p>
        )}
      </div>
      <span aria-hidden="true" className="floating-preview-hint">
        滚轮缩放 · 双击复位
      </span>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Floating preview root is missing.");

createRoot(root).render(
  <LocaleProvider>
    <FloatingPreviewApp />
  </LocaleProvider>,
);