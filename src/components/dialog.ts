import type { Child, PropValue } from "@natxocc/sigpro";
import { cn } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";
import { propGetter, readProp } from "../core/props.ts";
import { createOverlay, type OverlayOptions } from "./overlay.ts";

export interface DialogProps {
  /** Reactive open state, typically a SigPro signal: `open: isOpen`. */
  open: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  title?: Child;
  description?: Child;
  footer?: Child;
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

/**
 * Builds the overlay shared by Dialog, Modal and Drawer from dialog-like
 * props. `overrides` sets the variant, role and any per-component defaults.
 */
export function dialogOverlay(
  props: DialogProps,
  overrides: Partial<OverlayOptions> &
    Pick<OverlayOptions, "variant" | "role">,
  kids: unknown[] = [],
): Element {
  return createOverlay({
    open: propGetter(props.open, false),
    onOpenChange: props.onOpenChange,
    dismissible: props.dismissible !== false,
    showClose: props.showClose !== false,
    closeLabel: props.closeLabel,
    title: props.title,
    description: props.description,
    footer: props.footer,
    content: flattenChildren(kids),
    panelClass: cn(
      props.fullscreen && "sp-dialog--fullscreen",
      props.fullwidth && "sp-dialog--fullwidth",
      readProp(props.class),
    ),
    ...overrides,
  });
}

/**
 * Dialog — modal window with backdrop, focus trap and scroll lock.
 *
 *   const open = signal(false);
 *   Dialog({ open, onOpenChange: (v) => open(v), title: "Hola" }, content)
 */
export function Dialog(props: DialogProps, ...kids: Child[]): Element {
  return dialogOverlay(props, { variant: "dialog", role: "dialog" }, kids);
}

/**
 * Modal — like Dialog but non-dismissible (no close button, no Escape /
 * outside click). Requires explicit actions in `footer`.
 */
export function Modal(props: DialogProps, ...kids: Child[]): Element {
  return dialogOverlay(
    props,
    {
      variant: "dialog",
      role: "alertdialog",
      dismissible: false,
      showClose: false,
    },
    kids,
  );
}
