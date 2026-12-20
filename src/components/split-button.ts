import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating, listen } from "../primitives/floating.ts";
import type { Align, Side } from "../primitives/popper.ts";
import { buttonStyles, type ButtonSize, type ButtonVariant } from "./button.ts";
import { Menu, type MenuEntry } from "./menu.ts";
import { t } from "../lang/index.ts";

export interface SplitButtonProps {
  /** Main action label/content. */
  label: Child;
  /** Main action. */
  onClick?: () => void;
  /** Menu items for the secondary actions. */
  items: MenuEntry[];
  variant?: PropValue<ButtonVariant>;
  size?: PropValue<ButtonSize>;
  disabled?: PropValue<boolean>;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CARET = () =>
  h("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" },
    h("path", { d: "m6 9 6 6 6-6" }),
  );

/** SplitButton — primary action button with a dropdown of secondary actions. */
export function SplitButton(props: SplitButtonProps): Element {
  const {
    label,
    onClick,
    items,
    variant = "default",
    size,
    disabled,
    side = "bottom",
    align = "end",
    sideOffset = 6,
    class: cls,
    ...rest
  } = props;

  const open = signal(false);
  const guard = createDismissGuard();

  const mainBtn = h("button", {
    type: "button",
    class: mergeClass(buttonStyles({ variant, size }), "sp-split-btn-main"),
    disabled,
    onclick: onClick,
  }, label) as HTMLButtonElement;

  const toggleBtn = h("button", {
    type: "button",
    class: mergeClass(buttonStyles({ variant, size }), "sp-split-btn-toggle"),
    disabled,
    "aria-haspopup": "menu",
    "aria-expanded": () => (open() ? "true" : "false"),
    "aria-label": t("sp.moreOptions"),
  }, CARET()) as HTMLButtonElement;

  const menu = Menu({
    items,
    framed: true,
    onSelect: () => open(false),
  }) as HTMLElement;

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    onOutside: () => {
      guard.mark();
      open(false);
    },
    content: menu,
    anchor: toggleBtn,
    side,
    align,
    sideOffset,
    focusOnOpen: true,
    guard,
  });

  const disposeClick = listen(toggleBtn, "click", () => {
    if (guard.recent()) return;
    open(!open());
  });

  const disposeKey = listen(toggleBtn, "keydown", ((e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key === "ArrowDown" || ke.key === "Enter" || ke.key === " ") {
      ke.preventDefault();
      open(true);
    }
    if (ke.key === "Escape") open(false);
  }) as EventListener);

  const root = h("div", {
    ...rest,
    class: mergeClass("sp-split-btn", cls),
    role: "group",
  }, [mainBtn, toggleBtn]) as Element;

  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(() => {
    disposeClick();
    disposeKey();
    disposeFloating();
  });

  return root;
}
