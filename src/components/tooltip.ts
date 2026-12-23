import { effect, h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";
import { onCleanup, uid } from "../primitives/dom.ts";
import { bindHover } from "../primitives/hover.ts";
import type { Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";

export interface TooltipProps {
  /** Anchor element (usually a Button). */
  trigger: Element;
  side?: Side;
  /** Open delay in ms (default 120). */
  delay?: number;
  /** Distance from the trigger in px (default 6). */
  sideOffset?: number;
  class?: PropValue<string>;
}

/**
 * Tooltip — short text shown on hover/focus. Wired with `aria-describedby`.
 */
export function Tooltip(props: TooltipProps, ...kids: Child[]): Element {
  const { trigger, side = "top", delay = 120, sideOffset = 6, class: cls } = props;
  const id = uid("ig-tooltip");

  const panel = h(
    "div",
    { class: mergeClass("ig-tooltip", cls), role: "tooltip", id },
    flattenChildren(kids),
  ) as HTMLElement;

  const popup = createPopup({
    trigger,
    content: panel,
    side,
    sideOffset,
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
