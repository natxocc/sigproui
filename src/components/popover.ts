import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import type { Align, Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";

export interface PopoverProps {
  /** Anchor element (usually a Button). */
  trigger: Element;
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  children?: Child | Child[];
  /** Focus the first focusable element inside when opened (default false). */
  autoFocus?: boolean;
  side?: Side;
  align?: Align;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Popover — floating panel anchored to a trigger. Controlled or uncontrolled.
 *
 *   const open = signal(false);
 *   Popover({ trigger: Button({}, "Filtros"), open, onOpenChange: (v) => open(v),
 *             children: p("Contenido") })
 */
export function Popover(props: PopoverProps): Element {
  const {
    trigger,
    open,
    onOpenChange,
    children,
    autoFocus = false,
    side = "bottom",
    align = "center",
    class: cls,
  } = props;

  const panel = h(
    "div",
    {
      class: mergeClass("sp-popover", cls),
      role: "dialog",
      tabindex: "-1",
    },
    children,
  ) as HTMLElement;

  if (autoFocus) {
    panel
      .querySelector<HTMLElement>(
        'input:not([disabled]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])',
      )
      ?.setAttribute("data-autofocus", "");
  }

  const popup = createPopup({
    trigger,
    content: panel,
    open,
    onOpenChange,
    side,
    align,
    sideOffset: 6,
    focusOnOpen: autoFocus,
    toggleOnClick: true,
    onKeyDown: (e, api) => {
      if (trigger instanceof HTMLButtonElement) return;
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        api.setOpen(true);
      }
    },
  });

  return popup.root;
}
