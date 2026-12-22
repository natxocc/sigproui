import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";
import type { Align, Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";

export interface PopoverProps {
  /** Anchor element (usually a Button). */
  trigger: Element;
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  /** Focus the first focusable element inside when opened (default false). */
  autoFocus?: boolean;
  side?: Side;
  align?: Align;
  /** Distance from the trigger in px (default 6). */
  sideOffset?: number;
  /** Toggle the popup on trigger click (default true). Set false for editable inputs. */
  toggleOnClick?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Popover — floating panel anchored to a trigger. Controlled or uncontrolled.
 *
 *   const open = signal(false);
 *   Popover({ trigger: Button({}, "Filtros"), open, onOpenChange: (v) => open(v) },
 *           p("Contenido"))
 */
export function Popover(props: PopoverProps, ...kids: Child[]): Element {
  const {
    trigger,
    open,
    onOpenChange,
    autoFocus = false,
    side = "bottom",
    align = "center",
    sideOffset = 6,
    toggleOnClick = true,
    class: cls,
  } = props;

  const panel = h(
    "div",
    {
      class: mergeClass("sp-popover", cls),
      role: "dialog",
      tabindex: "-1",
    },
    flattenChildren(kids),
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
    sideOffset,
    focusOnOpen: autoFocus,
    toggleOnClick,
    ariaHaspopup: "dialog",
  });

  return popup.root;
}
