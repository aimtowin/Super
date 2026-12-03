import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { DialogShell } from "./ui/patterns";

export interface ConfirmActionDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly danger?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

/**
 * 2.5.4：轻量确认对话框（用于「移除资源库」等非破坏但需要二次确认的动作）。
 * 复用设置/创建对话框的母版与按钮样式，不额外引入弹窗体系。
 */
export function ConfirmActionDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  onCancel,
  onConfirm,
}: ConfirmActionDialogProps): ReactNode {
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => {
      cancelRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="dialog-backdrop">
      <DialogShell
        className="create-dialog confirm-action-dialog"
        dialogId="confirm-action-dialog"
        footer={
          <>
            <button
              className="secondary-button"
              onClick={onCancel}
              ref={cancelRef}
              type="button"
            >
              {cancelLabel}
            </button>
            <button
              className={`primary-button${danger ? " is-danger" : ""}`}
              onClick={onConfirm}
              type="button"
            >
              {confirmLabel}
            </button>
          </>
        }
        onRequestClose={onCancel}
        title={title}
      >
        <p className="confirm-action-message">{message}</p>
      </DialogShell>
    </div>,
    document.body,
  );
}