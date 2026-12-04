import { describe, expect, test } from "vitest";

import {
  resolveAiSearchEscapeAction,
  type AiSearchEscapeState,
} from "../../src/renderer/ai-search/ai-search-escape";

const base: AiSearchEscapeState = {
  open: true,
  planning: false,
  hasTemporaryCollection: false,
  topmost: true,
  composing: false,
  innerLayerOpen: false,
  defaultPrevented: false,
};

describe("AI 智能搜索 Escape 决策（2.5.7）", () => {
  test("打开且最上层时关闭页面", () => {
    expect(resolveAiSearchEscapeAction(base)).toEqual({ kind: "close" });
  });

  test("未打开时完全不接管", () => {
    expect(resolveAiSearchEscapeAction({ ...base, open: false })).toEqual({
      kind: "ignore",
    });
  });

  test("输入框聚焦不影响退出（键盘事件仍来自页面内）", () => {
    // 输入框聚焦不进入状态机：Esc 依旧退出整个 AI 页。
    expect(resolveAiSearchEscapeAction(base)).toEqual({ kind: "close" });
  });

  test("IME 组合中不关闭（候选窗的 Esc）", () => {
    expect(resolveAiSearchEscapeAction({ ...base, composing: true })).toEqual({
      kind: "ignore",
    });
  });

  test("非最上层时不接管，交给上层模态", () => {
    expect(resolveAiSearchEscapeAction({ ...base, topmost: false })).toEqual({
      kind: "ignore",
    });
  });

  test("页面内还有菜单/下拉时第一下 Esc 不关页面", () => {
    expect(resolveAiSearchEscapeAction({ ...base, innerLayerOpen: true })).toEqual({
      kind: "ignore",
    });
  });

  test("事件已被上层处理时不重复关闭（防双触发）", () => {
    expect(
      resolveAiSearchEscapeAction({ ...base, defaultPrevented: true }),
    ).toEqual({ kind: "ignore" });
  });

  test("请求进行中没有取消 API：吞掉 Esc，不关闭", () => {
    expect(resolveAiSearchEscapeAction({ ...base, planning: true })).toEqual({
      kind: "consume",
    });
  });

  test("结果态 Esc 等价「丢弃临时合集」退出", () => {
    expect(
      resolveAiSearchEscapeAction({ ...base, hasTemporaryCollection: true }),
    ).toEqual({ kind: "discard-temporary" });
  });

  test("请求中优先于结果态（planning 时不丢弃半成品）", () => {
    expect(
      resolveAiSearchEscapeAction({
        ...base,
        planning: true,
        hasTemporaryCollection: true,
      }),
    ).toEqual({ kind: "consume" });
  });
});