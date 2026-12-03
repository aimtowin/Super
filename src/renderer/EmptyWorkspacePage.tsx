import type { ReactNode } from "react";

import { BrandEmptyPage } from "./BrandEmptyPage";
import "./workspace-empty-254.css";

/**
 * 空白工作区欢迎页文案（2.5.4）。
 *
 * i18n 目录不在本次写范围内，先集中为常量；调用方可用同名 props 覆盖，
 * 后续补 emptyWorkspace.* 文案时只改调用处即可。
 */
export const EMPTY_WORKSPACE_SUBTITLE = "从左侧树目录访问";
export const EMPTY_WORKSPACE_PRIMARY_LABEL = "新建工作区";

export interface EmptyWorkspacePageProps {
  /**
   * 新建（或切换到新）工作区。App 接线前不传：胶囊按钮仍渲染但禁用，
   * 与 BrandEmptyPage 的索引胶囊保持同一策略。
   */
  readonly onCreateWorkspace?: () => void;
  /** 工作区操作进行中（如切换 / 保存未完成）时禁用胶囊按钮。 */
  readonly busy?: boolean;
  /** 可选文案覆盖（便于接入 i18n 或测试）。 */
  readonly subtitle?: string;
  /** 可选文案覆盖（便于接入 i18n 或测试）。 */
  readonly primaryLabel?: string;
}

/**
 * 2.5.4：关闭最后一个工作区后的空白工作区欢迎页。
 *
 * 复用 BrandEmptyPage 的品牌视觉（SUPER LIB 字标、雕花装饰线、胶囊按钮），
 * 只改副标题与主操作：副标题说明「从左侧树目录访问」，胶囊按钮为「新建工作区」，
 * 点击后由调用方创建 / 切换工作区；不显示「资源库索引」胶囊与索引专用引导行。
 *
 * 空白标记由 use-workspaces 的 closeWorkspace 生成；用户在该工作区发生任意内容
 * 导航后标记被清除，App 按常规工作区渲染内容。
 */
export function EmptyWorkspacePage({
  onCreateWorkspace,
  busy = false,
  subtitle = EMPTY_WORKSPACE_SUBTITLE,
  primaryLabel = EMPTY_WORKSPACE_PRIMARY_LABEL,
}: EmptyWorkspacePageProps = {}): ReactNode {
  return (
    <div className="empty-workspace-page" data-testid="empty-workspace-page">
      <BrandEmptyPage
        hideHint
        hideIndexButton
        onPrimaryAction={busy ? undefined : onCreateWorkspace}
        primaryIcon="plus"
        primaryLabel={primaryLabel}
        subtitle={subtitle}
      />
    </div>
  );
}