import type { Child, PropValue } from "sigpro";
import { createOverlay } from "./overlay.ts";

export interface DialogProps {
  /** Reactive open state, typically a SigPro signal: `open: isOpen`. */
  open: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  title?: Child;
  description?: Child;
  footer?: Child;
  children?: Child | Child[];
  /** Show the corner close button (default true). */
  showClose?: boolean;
  /** Close on backdrop click / Escape (default true). */
  dismissible?: boolean;
  closeLabel?: string;
  class?: PropValue<string>;
}

const toGetter = (v: PropValue<boolean>): (() => boolean) =>
  typeof v === "function" ? v : () => v;

const toClassString = (v: PropValue<string> | undefined): string | undefined =>
  typeof v === "function" ? v() : v;

/**
 * Dialog — modal window with backdrop, focus trap and scroll lock.
 *
 *   const open = signal(false);
 *   Dialog({ open, onOpenChange: (v) => open(v), title: "Hola" }, content)
 */
export function Dialog(props: DialogProps): Element {
  return createOverlay({
    open: toGetter(props.open),
    onOpenChange: props.onOpenChange,
    variant: "dialog",
    role: "dialog",
    dismissible: props.dismissible !== false,
    showClose: props.showClose !== false,
    closeLabel: props.closeLabel,
    title: props.title,
    description: props.description,
    footer: props.footer,
    content: props.children,
    panelClass: toClassString(props.class),
  });
}

/**
 * AlertDialog — like Dialog but non-dismissible (no close button, no Escape /
 * outside click). Requires explicit actions in `footer`.
 */
export function AlertDialog(props: DialogProps): Element {
  return createOverlay({
    open: toGetter(props.open),
    onOpenChange: props.onOpenChange,
    variant: "dialog",
    role: "alertdialog",
    dismissible: false,
    showClose: false,
    closeLabel: props.closeLabel,
    title: props.title,
    description: props.description,
    footer: props.footer,
    content: props.children,
    panelClass: toClassString(props.class),
  });
}
