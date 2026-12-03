import appIcon from "../../assets/icons/app.png";
import { Icon, type IconName } from "./Icons";
import { useT } from "./i18n";
import "./library-index-v2.css";

export interface BrandEmptyPageProps {
  /**
   * 打开资源库索引。App 接线前不传：按钮仍渲染但禁用，避免出现可点击却
   * 没有任何反应的入口。
   */
  readonly onOpenLibraryIndex?: () => void;
  /** 变体：替换副标题；缺省使用品牌空页的 i18n 文案。 */
  readonly subtitle?: string;
  /**
   * 变体：主胶囊按钮文案。提供时用一个主操作胶囊替换默认的「资源库索引」
   * 胶囊；不提供时品牌空页保持原索引入口形态。
   */
  readonly primaryLabel?: string;
  /** 变体：主胶囊按钮图标；缺省为 plus。 */
  readonly primaryIcon?: IconName;
  /**
   * 变体：主胶囊按钮点击回调。主胶囊在没有回调时禁用，避免出现可点击却
   * 没有任何反应的入口（与索引胶囊同一策略）。
   */
  readonly onPrimaryAction?: () => void;
  /** 变体：隐藏默认的「资源库索引」胶囊按钮。 */
  readonly hideIndexButton?: boolean;
  /** 变体：隐藏「图标 + 引导文案」行（该行文案是索引专用提示）。 */
  readonly hideHint?: boolean;
}

/**
 * 无活动资源库时的默认页面（2.5.1 阶段 4，2.5.3 增加索引入口）。
 *
 * 只有当前外观背景 + 浮雕 SUPER LIB 字样与极简雕花；2.5.3 在指引下方增加
 * 独立的「资源库索引」胶囊按钮，作为品牌空页上打开索引的常规入口。
 * 背景本身由 .app-shell 的主题变量绘制，因此深色 / 浅色 / 自定义外观自动跟随。
 *
 * 2.5.4 起支持可选变体（EmptyWorkspacePage 复用同一视觉）：自定义副标题、
 * 主胶囊按钮与隐藏索引胶囊 / 引导行。所有变体参数都有缺省值，不传任何新参数
 * 时渲染结果与 2.5.3 的资源库索引背景页完全一致。
 */
export function BrandEmptyPage({
  onOpenLibraryIndex,
  subtitle,
  primaryLabel,
  primaryIcon = "plus",
  onPrimaryAction,
  hideIndexButton = false,
  hideHint = false,
}: BrandEmptyPageProps = {}) {
  const t = useT();
  const indexAvailable = onOpenLibraryIndex !== undefined;
  const primaryAvailable = onPrimaryAction !== undefined;
  return (
    <div className="brand-empty-page" data-testid="brand-empty-page">
      <div className="brand-empty-ornament" aria-hidden="true">
        <span className="brand-empty-rule" />
        <span className="brand-empty-diamond" />
        <span className="brand-empty-rule" />
      </div>
      <p className="brand-empty-wordmark">{t("brandEmpty.wordmark")}</p>
      <p className="brand-empty-subtitle">
        {subtitle ?? t("brandEmpty.subtitle")}
      </p>
      <div className="brand-empty-ornament" aria-hidden="true">
        <span className="brand-empty-rule" />
        <span className="brand-empty-diamond" />
        <span className="brand-empty-rule" />
      </div>
      {hideHint ? null : (
        <div className="brand-empty-hint">
          <img alt="" aria-hidden="true" className="brand-empty-icon" src={appIcon} />
          <span>{t("brandEmpty.hint")}</span>
        </div>
      )}
      {primaryLabel === undefined ? null : (
        <button
          aria-label={primaryLabel}
          className="brand-empty-index-button brand-empty-primary-button"
          disabled={!primaryAvailable}
          onClick={onPrimaryAction}
          title={primaryLabel}
          type="button"
        >
          <Icon name={primaryIcon} size={14} />
          <span>{primaryLabel}</span>
        </button>
      )}
      {hideIndexButton ? null : (
        <button
          aria-label={
            indexAvailable
              ? t("brandEmpty.openIndexHint")
              : t("brandEmpty.openIndexUnavailable")
          }
          className="brand-empty-index-button"
          disabled={!indexAvailable}
          onClick={onOpenLibraryIndex}
          title={
            indexAvailable
              ? t("brandEmpty.openIndexHint")
              : t("brandEmpty.openIndexUnavailable")
          }
          type="button"
        >
          <Icon name="folder-tree" size={14} />
          <span>{t("brandEmpty.openIndex")}</span>
        </button>
      )}
    </div>
  );
}