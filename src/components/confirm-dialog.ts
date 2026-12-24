import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { Dialog } from "./dialog.ts";
import { Button } from "./button.ts";
import { t } from "../lang/index.ts";

export interface ConfirmDialogProps {
  open: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  title: Child;
  description?: Child;
  confirmLabel?: Child;
  cancelLabel?: Child;
  variant?: "default" | "error";
  onConfirm: () => void;
  dismissible?: boolean;
}

/**
 * Modal confirmation for destructive or irreversible actions.
 * Always use this instead of browser confirm() or double-click buttons.
 */
export function ConfirmDialog(props: ConfirmDialogProps): Element {
  const {
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    cancelLabel,
    variant = "error",
    onConfirm,
    dismissible = true,
  } = props;
  return Dialog(
    {
      open,
      onOpenChange: (value: boolean) => onOpenChange?.(value),
      title,
      description,
      dismissible,
      class: "ig-confirm-dialog",
      footer: [
        Button(
          {
            variant: "outline",
            onclick: () => onOpenChange?.(false),
          },
          cancelLabel ?? t("ig.cancel"),
        ),
        Button(
          {
            variant,
            onclick: () => {
              onConfirm();
              onOpenChange?.(false);
            },
          },
          confirmLabel ?? t("ig.confirm"),
        ),
      ],
    },
  ) as Element;
}
