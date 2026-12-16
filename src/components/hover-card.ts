import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { createFloating } from "../primitives/floating.ts";
import { bindHover } from "../primitives/hover.ts";
import type { Align, Side } from "../primitives/popper.ts";

export interface HoverCardProps {
  /** Rich content revealed on hover/focus. */
  children: Child | Child[];
  /** Anchor element (usually a Button). */
  trigger: Element;
  side?: Side;
  align?: Align;
  /** Open delay in ms (default 200). */
  delay?: number;
  class?: PropValue<string>;
}

/**
 * HoverCard — rich preview panel for links/avatars. Unlike Tooltip it can
 * contain interactive content; focus moving into the card keeps it open.
 */
export function HoverCard(props: HoverCardProps): Element {
  const {
    children,
    trigger,
    side = "bottom",
    align = "center",
    delay = 200,
    class: cls,
  } = props;
  const open = signal(false);

  const panel = h(
    "div",
    { class: mergeClass("sp-hovercard", cls), tabindex: "-1" },
    children,
  ) as HTMLElement;

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    content: panel,
    anchor: trigger as HTMLElement,
    side,
    align,
    sideOffset: 8,
    focusOnOpen: false,
  });

  const unbindHover = bindHover(trigger as HTMLElement, panel, (v) => open(v), delay, 120);

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    unbindHover();
    disposeFloating();
  });

  return root;
}
