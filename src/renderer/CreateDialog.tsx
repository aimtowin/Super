import { type FormEvent } from "react";
import { Icon } from "./Icons";
import { iconActionAttrs } from "./icon-action-attrs";
import { useT } from "./i18n";
import { DialogShell } from "./ui/patterns";

export type CreateLibraryPhase = "start" | "form" | "eagle" | "billfish";

export interface CreateDialogProps {
  open: boolean;
  /**
   * `form` is the Super library name prompt; `eagle`/`billfish` are the same
   * prompt after a validated external source, before choosing the save
   * location. `start` means "no dialog": 2.5.1 起无库默认页由品牌空页与资源库
   * 索引承担，创建入口只打开名称表单。
   */
  phase: CreateLibraryPhase;
  value: string;
  onValueChange: (val: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  /** Return from the name form to the previous surface (closes the dialog). */
  onBackToStart: () => void;
  busy?: boolean;
}

/**
 * Create / external-library name prompt (Super-kipk / y0au).
 *
 * 2.5.1 阶段 4：原来的无库起始页（最近资源库 + 创建/打开/导入）已升级为
 * 主工作区整页「资源库索引」；本对话框只保留命名步骤，外观仍是居中模态。
 */
export function CreateDialog({
  open,
  phase,
  value,
  onValueChange,
  onSubmit,
  onCancel,
  onBackToStart,
  busy = false,
}: CreateDialogProps) {
  const t = useT();
  if (!open || phase === "start") return null;

  const isBillfish = phase === "billfish";
  const isExternalLibrary = phase === "eagle" || isBillfish;
  const title = isExternalLibrary
    ? t(isBillfish ? "dialog.openBillfishLibrary.title" : "dialog.openEagleLibrary.title")
    : t("empty.noLibraryTitle");
  const body = isExternalLibrary
    ? t(isBillfish ? "dialog.openBillfishLibrary.body" : "dialog.openEagleLibrary.body")
    : t("empty.noLibraryBody");
  const nameLabel = isExternalLibrary
    ? t(isBillfish ? "dialog.openBillfishLibrary.name" : "dialog.openEagleLibrary.name")
    : t("dialog.createLibrary.name");
  const nameHelp = isExternalLibrary
    ? t(isBillfish ? "dialog.openBillfishLibrary.help" : "dialog.openEagleLibrary.help")
    : t("dialog.createLibrary.help");
  const submitLabel = isExternalLibrary
    ? t(isBillfish ? "dialog.openBillfishLibrary.submit" : "dialog.openEagleLibrary.submit")
    : t("dialog.createLibrary.submit");

  return (
    <div className="dialog-backdrop" role="presentation">
      <DialogShell
        className="create-dialog create-library-dialog"
        dialogId="create-library-dialog"
        headerActions={(
          <button
            className="dialog-close"
            onClick={onCancel}
            type="button"
            {...iconActionAttrs(t("common.cancel"))}
          >
            <Icon name="close" size={16} />
          </button>
        )}
        style={{ padding: 0 }}
        title={title}
        description={(
          <span className="create-library-lead">
            {body}
          </span>
        )}
      >
        <form
          className="create-library-form"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            if (!value.trim() || busy) return;
            onSubmit();
          }}
        >
          <label className="field-label" htmlFor="dialog-name">
            {nameLabel}
          </label>
          <input
            autoFocus
            className="text-field"
            disabled={busy}
            id="dialog-name"
            maxLength={255}
            onChange={(event) => onValueChange(event.target.value)}
            value={value}
          />
          {nameHelp.trim() ? (
            <p className="field-help">{nameHelp}</p>
          ) : null}
          <div className="dialog-actions">
            {isExternalLibrary ? (
              <button
                className="secondary-button"
                disabled={busy}
                onClick={onBackToStart}
                type="button"
              >
                {t("common.back")}
              </button>
            ) : null}
            <button
              className="primary-button"
              disabled={busy || !value.trim()}
              type="submit"
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </DialogShell>
    </div>
  );
}