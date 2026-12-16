import type { PropValue } from "sigpro";
import { createOverlay } from "./overlay.ts";
import type { DialogProps } from "./dialog.ts";
import type { OverlayVariant } from "./overlay.ts";

export type DrawerSide = "left" | "right" | "top" | "bottom";
/** @deprecated Use DrawerSide. */
export type SheetSide = DrawerSide;

export interface DrawerProps extends DialogProps {
  side?: DrawerSide;
}
/** @deprecated Use DrawerProps. */
export type SheetProps = DrawerProps;

const toGetter = (v: PropValue<boolean>): (() => boolean) =>
  typeof v === "function" ? v : () => v;

const toClassString = (v: PropValue<string> | undefined): string | undefined =>
  typeof v === "function" ? v() : v;

/**
 * Drawer — panel that slides in from an edge (default: left). The bottom
 * side shows a drag handle.
 */
export function Drawer(props: DrawerProps): Element {
  const side = props.side ?? "left";
  const variant: OverlayVariant =
    side === "bottom" ? "drawer" : (`sheet-${side}` as OverlayVariant);
  return createOverlay({
    open: toGetter(props.open),
    onOpenChange: props.onOpenChange,
    variant,
    role: "dialog",
    dismissible: props.dismissible !== false,
    showClose: props.showClose !== false,
    closeLabel: props.closeLabel,
    title: props.title,
    description: props.description,
    footer: props.footer,
    children: props.children,
    panelClass: toClassString(props.class),
  });
}

/** Sheet — alias of Drawer (defaults to right side). */
export function Sheet(props: DrawerProps): Element {
  return Drawer({ side: "right", ...props });
}
