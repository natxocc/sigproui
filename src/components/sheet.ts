import type { PropValue } from "sigpro";
import { createOverlay } from "./overlay.ts";
import type { DialogProps } from "./dialog.ts";

export type SheetSide = "left" | "right" | "top" | "bottom";

export interface SheetProps extends DialogProps {
  side?: SheetSide;
}

const toGetter = (v: PropValue<boolean>): (() => boolean) =>
  typeof v === "function" ? v : () => v;

const toClassString = (v: PropValue<string> | undefined): string | undefined =>
  typeof v === "function" ? v() : v;

/**
 * Sheet — panel that slides in from an edge (left/right/top/bottom).
 */
export function Sheet(props: SheetProps): Element {
  const side = props.side ?? "right";
  return createOverlay({
    open: toGetter(props.open),
    onOpenChange: props.onOpenChange,
    variant: `sheet-${side}`,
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
 * Drawer — bottom sheet with a drag handle (visual affordance).
 */
export function Drawer(props: DialogProps): Element {
  return createOverlay({
    open: toGetter(props.open),
    onOpenChange: props.onOpenChange,
    variant: "drawer",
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
