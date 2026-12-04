import { useEffect, useRef, type RefObject } from "react";

import { isImeKeyboardEvent } from "../ime-safe-dismiss";
import {
  resolveAiSearchEscapeAction,
  type AiSearchEscapeAction,
} from "./ai-search-escape";

/** 页面内部打开的菜单/下拉层（AI 搜索页当前没有，保留给后续筛选器）。 */
const INNER_LAYER_SELECTOR = [
  '[role="menu"]:not([hidden])',
  '[role="listbox"]:not([hidden])',
  '[data-ai-search-popover="true"]:not([hidden])',
].join(",");

function lastModalDialog(): Element | null {
  const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
  return dialogs.item(dialogs.length - 1);
}

function isTopmostDialog(root: HTMLElement | null): boolean {
  if (root === null) return false;
  const topmost = lastModalDialog();
  return topmost !== null && root.contains(topmost);
}

function hasInnerLayer(root: HTMLElement | null): boolean {
  if (root === null) return false;
  return root.querySelector(INNER_LAYER_SELECTOR) !== null;
}

export interface UseAiSearchEscapeOptions {
  readonly open: boolean;
  readonly planning: boolean;
  readonly hasTemporaryCollection: boolean;
  /** 对话框最外层元素（用于最上层判定与内部弹层判定）。 */
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly onClose: () => void;
  readonly onDiscardTemporary: () => void;
}

/**
 * AI 智能搜索页的 Escape 退出（2.5.7）。
 *
 * 监听注册在 `window` 捕获阶段：比 App 的 `document` 捕获监听更早，
 * 因此当本对话框是最上层模态时可以完整接管（并阻止下层把手势当成别的事）；
 * 不是最上层时返回 `ignore`，由上层模态处理。
 *
 * 与 `DialogShell` 自带的 `onRequestClose` 互斥使用：本组件**不**给
 * DialogShell 传 onRequestClose，避免同一次按键被关两次（双触发）。
 */
export function useAiSearchEscape({
  open,
  planning,
  hasTemporaryCollection,
  rootRef,
  onClose,
  onDiscardTemporary,
}: UseAiSearchEscapeOptions): void {
  // 回调放 ref：输入过程中对话框每次按键都会重渲染，避免反复解绑/绑定监听。
  const callbacksRef = useRef({ onClose, onDiscardTemporary });
  useEffect(() => {
    callbacksRef.current = { onClose, onDiscardTemporary };
  });

  useEffect(() => {
    if (!open) return;

    const run = (action: AiSearchEscapeAction): void => {
      switch (action.kind) {
        case "close":
          callbacksRef.current.onClose();
          return;
        case "discard-temporary":
          callbacksRef.current.onDiscardTemporary();
          return;
        case "consume":
        case "ignore":
          return;
      }
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      const root = rootRef.current;
      const action = resolveAiSearchEscapeAction({
        open,
        planning,
        hasTemporaryCollection,
        topmost: isTopmostDialog(root),
        composing: isImeKeyboardEvent(event),
        innerLayerOpen: hasInnerLayer(root),
        defaultPrevented: event.defaultPrevented,
      });
      if (action.kind === "ignore") return;
      // 接管：阻止下层（工作区查看器 / 选区 / 其他模态）也处理这次 Esc。
      event.preventDefault();
      event.stopPropagation();
      run(action);
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, planning, hasTemporaryCollection, rootRef]);
}