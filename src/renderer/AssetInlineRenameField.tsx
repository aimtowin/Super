import { useEffect, useRef, type ReactNode } from "react";

export interface AssetInlineRenameFieldProps {
  value: string;
  /** 保留的扩展名长度（含分隔点）；0 表示无扩展名。 */
  extensionLength: number;
  disabled: boolean;
  error: string | null;
  ariaLabel: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  onCancel: () => void;
}

/**
 * 素材卡片行内重命名输入框（2.5.1 阶段 6）。
 *
 * 修复旧行为：进入编辑时选区落在整个文件名末尾，用户必须先删掉后缀才能改名。
 * 现在按 Windows 资源管理器习惯，一次性选中「不含扩展名的主体名称」，扩展名与
 * 分隔点保持未选中；用户在编辑过程中自己调整的选区不会被后续渲染覆盖。
 * 拆分规则与 useAssetRename（path.posix.extname 语义）一致：无后缀全选，
 * 前导点文件（.gitkeep）整体视为主体名，多点名称只排除最后一段扩展名。
 */
export function AssetInlineRenameField({
  value,
  extensionLength,
  disabled,
  error,
  ariaLabel,
  onChange,
  onCommit,
  onCancel,
}: AssetInlineRenameFieldProps): ReactNode {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const baseLength = Math.max(0, value.length - Math.max(0, extensionLength));
    input.setSelectionRange(0, baseLength);
    // Only the first frame of this editing session owns the selection; later
    // user selections (including dragging after typing) are left untouched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span className="asset-inline-rename">
      <input
        aria-label={ariaLabel}
        className="text-field asset-inline-rename-input"
        disabled={disabled}
        onBlur={() => onCommit()}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "Enter") {
            event.preventDefault();
            onCommit();
          } else if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        onMouseDown={(event) => event.stopPropagation()}
        ref={inputRef}
        value={value}
      />
      {error ? (
        <span className="asset-inline-rename-error">{error}</span>
      ) : null}
    </span>
  );
}