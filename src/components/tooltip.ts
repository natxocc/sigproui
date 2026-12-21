import { effect, h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { onCleanup, uid } from "../primitives/dom.ts";
import { bindHover } from "../primitives/hover.ts";
import type { Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";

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
  const id = uid("sp-tooltip");

  const panel = h(
    "div",
    { class: mergeClass("sp-tooltip", cls), role: "tooltip", id },
    children,
  ) as HTMLElement;

  const popup = createPopup({
    trigger,
    content: panel,
    side,
    sideOffset: 6,
    focusOnOpen: false,
  });

  const unbindHover = bindHover(
    trigger as HTMLElement,
    panel,
    (v) => popup.setOpen(v),
    delay,
    60,
  );

  const stopAria = effect(() => {
    if (popup.open()) trigger.setAttribute("aria-describedby", id);
    else trigger.removeAttribute("aria-describedby");
  });

  onCleanup(popup.root, unbindHover, stopAria);
  return popup.root;
}
