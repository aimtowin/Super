import type { ReactNode, RefObject } from "react";

import { Icon } from "./Icons";
import { useT } from "./i18n";

export interface WorkspaceSearchProps {
  disabled: boolean;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  history: readonly string[];
  onClearHistory: () => void;
}

/**
 * 工作区搜索框（2.5.1 阶段 5）：从旧顶栏移到「工作区」标签同一行。
 *
 * 保留原有行为：语法帮助按钮、最近搜索 datalist、清除历史、清空当前输入，
 * 200ms 防抖与请求过期保护仍由 App 的搜索状态机负责，这里只是受控输入。
 */
export function WorkspaceSearch({
  disabled,
  value,
  onChange,
  onSubmit,
  inputRef,
  history,
  onClearHistory,
}: WorkspaceSearchProps): ReactNode {
  const t = useT();
  return (
    <form
      className="toolbar-workspace-search workspace-search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      role="search"
    >
      <div className={`search-control-wrap${value.trim() ? " has-value" : ""}`}>
        <Icon name="search" size={15} />
        <input
          aria-label={t("toolbar.searchLibrary")}
          className="search-control"
          disabled={disabled}
          list="super-search-history"
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("toolbar.searchPlaceholder")}
          ref={inputRef}
          type="search"
          value={value}
        />
        <datalist id="super-search-history">
          {history.map((query) => (
            <option key={query} value={query} />
          ))}
        </datalist>
        {history.length > 0 ? (
          <button
            aria-label={t("localUpgrade.clearHistory")}
            className="search-syntax-help"
            onClick={onClearHistory}
            type="button"
          >
            ×
          </button>
        ) : null}
        <button
          aria-label={t("toolbar.searchSyntax")}
          className="search-syntax-help"
          data-hover-tip={t("toolbar.searchSyntaxHint")}
          data-hover-tip-variant="search-syntax"
          type="button"
        >
          ?
        </button>
        {value.trim() !== "" ? (
          <button
            aria-label={t("toolbar.clearSearch")}
            className="search-clear-btn"
            disabled={disabled}
            onClick={() => onChange("")}
            type="button"
          >
            <Icon name="close" size={12} />
          </button>
        ) : null}
      </div>
    </form>
  );
}