import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * 2.5.2：布局切换过渡。
 *
 * 面板显隐、窗口尺寸拖拽会让瀑布流一次性重排；这里用 ResizeObserver + rAF
 * 侦测「布局是否仍在变化」，只在变化期间显示遮罩，安静下来后立即收起。
 * 不使用固定时长的假动画：视觉时长完全由真实布局收敛速度决定（通常远小于
 * 1s），并保留 950ms 的失效保护上限，避免观察者异常时遮罩常驻。
 *
 * 2.5.4：修复「正在切换布局…」偶发常驻：
 * - 窗口最小化/切后台时 rAF 会暂停，增加独立失效定时器兜底；
 * - 连续布局变化超过上限后进入「等待安静」抑制态，避免 ResizeObserver 每次
 *   回调立即重新点亮遮罩（此前会形成 隐藏→下一帧又显示 的永续循环）；
 * - 页面隐藏时直接结束，避免恢复窗口时看到残留遮罩。
 */
const QUIET_FRAME_MS = 120;
const HARD_CAP_MS = 950;
/** 正常收敛后短暂冷却，防止同一帧的多条回调重新点亮。 */
const COOLDOWN_MS = 180;
/** 触发硬上限后，必须观察到一次真正的安静间隔才允许再次显示。 */
const SUPPRESS_REARM_QUIET_MS = 240;

export interface LayoutTransition {
  readonly active: boolean;
  /** 显式触发一次过渡（面板开关等主动布局命令）。 */
  readonly pulse: () => void;
}

export function useLayoutTransition(
  target: RefObject<HTMLElement | null>,
): LayoutTransition {
  const [active, setActive] = useState(false);
  const state = useRef({
    active: false,
    /** 硬上限后等待安静，期间无论收到多少 resize 回调都不重新点亮。 */
    suppressed: false,
    startedAt: 0,
    lastChangeAt: 0,
    cooldownUntil: 0,
  });

  const finish = useCallback((suppress: boolean) => {
    const current = state.current;
    current.suppressed = suppress;
    current.cooldownUntil = performance.now() + COOLDOWN_MS;
    if (!current.active) return;
    current.active = false;
    setActive(false);
  }, []);

  const pulse = useCallback(() => {
    const current = state.current;
    const now = performance.now();
    if (typeof document !== "undefined" && document.hidden) {
      if (current.active) finish(false);
      return;
    }
    if (current.active) {
      current.lastChangeAt = now;
      return;
    }
    if (current.suppressed) {
      // 只有当「上一次回调已经过去一个安静窗口」才说明这次是新的布局爆发；
      // 连续 resize 期间保持抑制，避免遮罩在硬上限后反复闪回。
      if (now - current.lastChangeAt <= SUPPRESS_REARM_QUIET_MS) {
        current.lastChangeAt = now;
        return;
      }
      current.suppressed = false;
    }
    if (now < current.cooldownUntil) return;
    current.lastChangeAt = now;
    current.startedAt = now;
    current.active = true;
    setActive(true);
  }, [finish]);

  useEffect(() => {
    if (!active) return undefined;
    let frame = window.requestAnimationFrame(function tick() {
      const current = state.current;
      if (!current.active) return;
      const now = performance.now();
      if (now - current.startedAt > HARD_CAP_MS) {
        finish(true);
        return;
      }
      if (now - current.lastChangeAt > QUIET_FRAME_MS) {
        finish(false);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    });
    // rAF 在最小化/后台窗口会暂停；独立定时器保证硬上限一定生效。
    const failsafe = window.setTimeout(
      () => finish(true),
      HARD_CAP_MS + 50,
    );
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(failsafe);
    };
  }, [active, finish]);

  useEffect(() => {
    const element = target.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(() => pulse());
    observer.observe(element);
    const onResize = () => pulse();
    const onVisibilityChange = () => {
      if (document.hidden) finish(true);
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [finish, pulse, target]);

  return { active, pulse };
}