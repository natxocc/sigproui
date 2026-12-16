import { effect, h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { uid } from "../primitives/dom.ts";
import { createFloating, listen } from "../primitives/floating.ts";
import { bindHover } from "../primitives/hover.ts";
import type { Side } from "../primitives/popper.ts";

export interface TooltipProps {
  /** Content of the tooltip. */
  children: Child;
  /** Anchor element (usually a Button). */
  trigger: Element;
  side?: Side;
  /** Open delay in ms (default 120). */
  delay?: number;
  class?: PropValue<string>;
}

/**
 * Tooltip — short text shown on hover/focus. Wired with `aria-describedby`.
 */
export function Tooltip(props: TooltipProps): Element {
  const { children, trigger, side = "top", delay = 120, class: cls } =
    props;
  const open = signal(false);
  const id = uid("sp-tooltip");

  const panel = h(
    "div",
    { class: mergeClass("sp-tooltip", cls), role: "tooltip", id },
    children,
  ) as HTMLElement;

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    content: panel,
    anchor: trigger as HTMLElement,
    side,
    sideOffset: 6,
    focusOnOpen: false,
  });

  const unbindHover = bindHover(trigger as HTMLElement, panel, (v) => open(v), delay, 60);

  const stopAria = effect(() => {
    if (open()) trigger.setAttribute("aria-describedby", id);
    else trigger.removeAttribute("aria-describedby");
  });

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    stopAria();
    unbindHover();
    disposeFloating();
  });

  return root;
}
