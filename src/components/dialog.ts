import type { Child, PropValue } from "sigpro";
import { cn } from "../core/cn.ts";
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
  /** Stretch the panel to the full viewport width (keeps margins, border and radius). */
  fullwidth?: boolean;
  /** Take over the whole screen: no margins, border or radius. Wins over `fullwidth`. */
  fullscreen?: boolean;
  class?: PropValue<string>;
}

const toGetter = (v: PropValue<boolean>): (() => boolean) =>
  typeof v === "function" ? v : () => v;

const toClassString = (v: PropValue<string> | undefined): string | undefined =>
  typeof v === "function" ? v() : v;

/** Size modifier classes for the dialog panel, merged with the user `class`. */
const sizeClasses = (props: DialogProps): string =>
  cn(
    props.fullscreen && "sp-dialog--fullscreen",
    props.fullwidth && "sp-dialog--fullwidth",
  );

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
    children: props.children,
    panelClass: cn(sizeClasses(props), toClassString(props.class)),
  });
}

/**
 * Modal — like Dialog but non-dismissible (no close button, no Escape /
 * outside click). Requires explicit actions in `footer`.
 */
export function Modal(props: DialogProps): Element {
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
    children: props.children,
    panelClass: cn(sizeClasses(props), toClassString(props.class)),
  });
}
