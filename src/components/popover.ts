import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating, listen } from "../primitives/floating.ts";
import type { Align, Side } from "../primitives/popper.ts";

export interface PopoverProps {
  /** Anchor element (usually a Button). */
  trigger: Element;
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  content?: Child | Child[];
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
 *             content: p("Contenido") })
 */
export function Popover(props: PopoverProps): Element {
  const {
    trigger,
    open,
    onOpenChange,
    content,
    children,
    autoFocus = false,
    side = "bottom",
    align = "center",
    class: cls,
  } = props;

  const state = useStateValue<boolean>(open, false, onOpenChange);
  const guard = createDismissGuard();

  const panel = h(
    "div",
    {
      class: mergeClass("sp-popover", cls),
      role: "dialog",
      tabindex: "-1",
    },
    content ?? children,
  ) as HTMLElement;

  if (autoFocus) {
    panel
      .querySelector<HTMLElement>(
        'input:not([disabled]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])',
      )
      ?.setAttribute("data-autofocus", "");
  }

  const disposeFloating = createFloating({
    open: () => state.read(),
    onClose: () => state.write(false),
    onOutside: () => {
      guard.mark();
      state.write(false);
    },
    content: panel,
    anchor: trigger as HTMLElement,
    side,
    align,
    sideOffset: 6,
    focusOnOpen: autoFocus,
    guard,
  });

  const disposeClick = listen(trigger, "click", () => {
    if (guard.recent()) return;
    state.write(!state.read());
  });

  const disposeKey = listen(trigger, "keydown", ((e: Event) => {
    const ke = e as KeyboardEvent;
    if (trigger instanceof HTMLButtonElement) return;
    if (ke.key === "ArrowDown" || ke.key === "Enter" || ke.key === " ") {
      ke.preventDefault();
      state.write(true);
    }
  }) as EventListener);

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    disposeClick();
    disposeKey();
    disposeFloating();
  });

  return root;
}
