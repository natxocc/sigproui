import type { Child } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import { dialogOverlay } from "./dialog.ts";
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

/**
 * Drawer — panel that slides in from an edge (default: left). The bottom
 * side shows a drag handle.
 */
export function Drawer(props: DrawerProps, ...kids: Child[]): Element {
  const side = props.side ?? "left";
  const variant: OverlayVariant =
    side === "bottom" ? "drawer" : (`sheet-${side}` as OverlayVariant);
  return dialogOverlay(
    props,
    {
      variant,
      role: "dialog",
      panelClass: readProp(props.class),
    },
    kids,
  );
}

/** Sheet — alias of Drawer (defaults to right side). */
export function Sheet(props: DrawerProps, ...kids: Child[]): Element {
  return Drawer({ side: "right", ...props }, ...kids);
}
