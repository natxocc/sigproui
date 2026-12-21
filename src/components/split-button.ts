import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import type { Align, Side } from "../primitives/popper.ts";
import { createPopup } from "./_popup.ts";
import { buttonStyles, type ButtonSize, type ButtonVariant } from "./button.ts";
import { Menu, type MenuEntry } from "./menu.ts";
import { Icon } from "./icon.ts";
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

const CARET = (): Element => Icon({ name: "chevron-down", size: 16 });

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

  const mainBtn = h("button", {
    type: "button",
    class: mergeClass(buttonStyles({ variant, size }), "sp-split-btn-main"),
    disabled,
    onclick: onClick,
  }, label) as HTMLButtonElement;

  let root!: Element;
  const popup = createPopup({
    trigger: (api) =>
      h("button", {
        type: "button",
        class: mergeClass(buttonStyles({ variant, size }), "sp-split-btn-toggle"),
        disabled,
        "aria-haspopup": "menu",
        "aria-expanded": () => (api.open() ? "true" : "false"),
        "aria-label": t("sp.moreOptions"),
      }, CARET()) as HTMLButtonElement,
    content: (api) =>
      Menu({
        items,
        framed: true,
        class: "sp-split-btn-menu",
        // The dropdown follows the button size (icon buttons use the default).
        size: () => {
          const s = readProp(size);
          return s === "sm" || s === "lg" ? s : "default";
        },
        onSelect: () => api.setOpen(false),
      }) as HTMLElement,
    // Measure against the whole group so the menu is as wide as the split button.
    anchor: () => root as HTMLElement,
    matchWidth: true,
    side,
    align,
    sideOffset,
    focusOnOpen: true,
    toggleOnClick: true,
    onKeyDown: (ke, api) => {
      if (ke.key === "ArrowDown" || ke.key === "Enter" || ke.key === " ") {
        ke.preventDefault();
        api.setOpen(true);
      }
      if (ke.key === "Escape") api.setOpen(false);
    },
    wrap: false,
  });

  root = h("div", {
    ...rest,
    class: mergeClass("sp-split-btn", cls),
    role: "group",
  }, [mainBtn, popup.root]) as Element;
  return root;
}
