import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * 2.5.2：布局切换过渡。
 *
 * 面板显隐、窗口尺寸拖拽会让瀑布流一次性重排；这里用 ResizeObserver + rAF
 * 侦测「布局是否仍在变化」，只在变化期间显示遮罩，安静下来后立即收起。
 * 不使用固定时长的假动画：视觉时长完全由真实布局收敛速度决定（通常远小于
 * 1s），并保留 950ms 的失效保护上限，避免观察者异常时遮罩常驻。
 */
const QUIET_FRAME_MS = 120;
const HARD_CAP_MS = 950;

export interface LayoutTransition {
  readonly active: boolean;
  /** 显式触发一次过渡（面板开关等主动布局命令）。 */
  readonly pulse: () => void;
}

export function useLayoutTransition(
  target: RefObject<HTMLElement | null>,
): LayoutTransition {
  const [active, setActive] = useState(false);
  const state = useRef({ active: false, startedAt: 0, lastChangeAt: 0 });

  const pulse = useCallback(() => {
    const current = state.current;
    const now = performance.now();
    current.lastChangeAt = now;
    if (current.active) return;
    current.active = true;
    current.startedAt = now;
    setActive(true);
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    let frame = window.requestAnimationFrame(function tick() {
      const current = state.current;
      if (!current.active) return;
      const now = performance.now();
      if (
        now - current.lastChangeAt > QUIET_FRAME_MS ||
        now - current.startedAt > HARD_CAP_MS
      ) {
        current.active = false;
        setActive(false);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active]);

  useEffect(() => {
    const element = target.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(() => pulse());
    observer.observe(element);
    const onResize = () => pulse();
    window.addEventListener("resize", onResize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [pulse, target]);

  return { active, pulse };
}