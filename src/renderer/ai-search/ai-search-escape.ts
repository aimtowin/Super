/**
 * AI 智能搜索（2.5.7）：Escape 退出决策（纯函数）。
 *
 * 该对话框不在 App 的 `dialog-escape-stack` 快照里（App 侧未登记），因此由
 * 组件自身接管 Escape。决策保持纯函数，便于单测覆盖下列真实场景：
 * - 输入框聚焦：仍然关闭（用户期望 Esc 退出整个 AI 页）；
 * - IME 组合中（isComposing / keyCode 229 / key === "Process"）：不关闭；
 * - 页面内还有菜单/下拉打开：第一下 Esc 只关那一层，不关页面；
 * - 另一个模态位于其上层（如致命错误、重命名）：不接管，交给上层；
 * - 事件已被上层处理（defaultPrevented）：不重复关闭（防双触发）；
 * - 请求进行中（planning）：没有取消 API，忽略 Esc，避免关闭后遗留临时合集；
 * - 已生成临时合集：Esc 等价「丢弃临时合集」退出，避免用户被结果态困住。
 */

export interface AiSearchEscapeState {
  /** 对话框当前是否可见。 */
  readonly open: boolean;
  /** 是否正在请求 AI（无取消能力）。 */
  readonly planning: boolean;
  /** 是否已生成临时智能合集（结果态）。 */
  readonly hasTemporaryCollection: boolean;
  /** 该对话框是否是当前最上层模态。 */
  readonly topmost: boolean;
  /** 键盘事件是否来自 IME 组合（isComposing / 229 / Process）。 */
  readonly composing: boolean;
  /** 页面内部是否还有打开的菜单/下拉层。 */
  readonly innerLayerOpen: boolean;
  /** 事件是否已被更上层处理（preventDefault）。 */
  readonly defaultPrevented: boolean;
}

export type AiSearchEscapeAction =
  /** 不接管：不 preventDefault，让上层/系统继续处理。 */
  | { readonly kind: "ignore" }
  /** 接管并吞掉事件：调用方按同一套键盘路径处理，但不重复关闭。 */
  | { readonly kind: "consume" }
  /** 关闭对话框（等价右上角 × / 「取消」）。 */
  | { readonly kind: "close" }
  /** 丢弃临时合集并退出（等价「丢弃临时合集」）。 */
  | { readonly kind: "discard-temporary" };

export function resolveAiSearchEscapeAction(
  state: AiSearchEscapeState,
): AiSearchEscapeAction {
  if (!state.open) return { kind: "ignore" };
  // IME 组合中的 Esc 属于候选窗，不能当作退出。
  if (state.composing) return { kind: "ignore" };
  if (state.defaultPrevented) return { kind: "ignore" };
  // 非最上层：交给覆盖它的模态，避免同时关两层。
  if (!state.topmost) return { kind: "ignore" };
  // 页面内弹层优先：第一下 Esc 只收起弹层（由弹层自己处理）。
  if (state.innerLayerOpen) return { kind: "ignore" };
  // 请求进行中：没有取消 API；吞掉 Esc，避免误以为已关闭。
  if (state.planning) return { kind: "consume" };
  if (state.hasTemporaryCollection) return { kind: "discard-temporary" };
  return { kind: "close" };
}