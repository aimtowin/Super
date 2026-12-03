import appIcon from "../../assets/icons/app.png";
import { Icon } from "./Icons";
import { useT } from "./i18n";
import "./library-index-v2.css";

export interface BrandEmptyPageProps {
  /**
   * 打开资源库索引。App 接线前不传：按钮仍渲染但禁用，避免出现可点击却
   * 没有任何反应的入口。
   */
  readonly onOpenLibraryIndex?: () => void;
}

/**
 * 无活动资源库时的默认页面（2.5.1 阶段 4，2.5.3 增加索引入口）。
 *
 * 只有当前外观背景 + 浮雕 SUPER LIB 字样与极简雕花；2.5.3 在指引下方增加
 * 独立的「资源库索引」胶囊按钮，作为品牌空页上打开索引的常规入口。
 * 背景本身由 .app-shell 的主题变量绘制，因此深色 / 浅色 / 自定义外观自动跟随。
 */
export function BrandEmptyPage({
  onOpenLibraryIndex,
}: BrandEmptyPageProps = {}) {
  const t = useT();
  const available = onOpenLibraryIndex !== undefined;
  return (
    <div className="brand-empty-page" data-testid="brand-empty-page">
      <div className="brand-empty-ornament" aria-hidden="true">
        <span className="brand-empty-rule" />
        <span className="brand-empty-diamond" />
        <span className="brand-empty-rule" />
      </div>
      <p className="brand-empty-wordmark">{t("brandEmpty.wordmark")}</p>
      <p className="brand-empty-subtitle">{t("brandEmpty.subtitle")}</p>
      <div className="brand-empty-ornament" aria-hidden="true">
        <span className="brand-empty-rule" />
        <span className="brand-empty-diamond" />
        <span className="brand-empty-rule" />
      </div>
      <div className="brand-empty-hint">
        <img alt="" aria-hidden="true" className="brand-empty-icon" src={appIcon} />
        <span>{t("brandEmpty.hint")}</span>
      </div>
      <button
        aria-label={
          available
            ? t("brandEmpty.openIndexHint")
            : t("brandEmpty.openIndexUnavailable")
        }
        className="brand-empty-index-button"
        disabled={!available}
        onClick={onOpenLibraryIndex}
        title={
          available
            ? t("brandEmpty.openIndexHint")
            : t("brandEmpty.openIndexUnavailable")
        }
        type="button"
      >
        <Icon name="folder-tree" size={14} />
        <span>{t("brandEmpty.openIndex")}</span>
      </button>
    </div>
  );
}