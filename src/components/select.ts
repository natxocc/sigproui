import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { readProp } from "../core/props.ts";
import { uid } from "../primitives/dom.ts";
import { createPopup } from "./_popup.ts";
import { createSelection } from "./_selection.ts";
import { Icon } from "./icon.ts";

export type SelectSize = "sm" | "default" | "lg";

export interface SelectItem {
  value: string;
  /** String label used for display and typeahead. */
  label: string;
  /** Optional leading visual (icon, color dot, …) rendered before the label. */
  icon?: Child;
  disabled?: boolean;
}

interface SelectSharedProps {
  items: PropValue<SelectItem[]>;
  placeholder?: string;
  disabled?: PropValue<boolean>;
  size?: PropValue<SelectSize>;
  class?: PropValue<string>;
  side?: "top" | "bottom";
  [key: string]: unknown;
}

export interface SelectSingleProps extends SelectSharedProps {
  multiple?: false;
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
}

export interface SelectMultipleProps extends SelectSharedProps {
  multiple: true;
  value?: PropValue<string[] | null>;
  onValueChange?: (value: string[]) => void;
}

export type SelectProps = SelectSingleProps | SelectMultipleProps;

const CHECK_SVG = (): Element =>
  Icon({ name: "check", size: 16, class: "sp-select-check" });

const CHEVRON_SVG = (): Element =>
  Icon({ name: "chevron-down", size: 16, class: "sp-select-chevron" });

const selectStyles = cva("sp-select-root", {
  variants: {
    size: {
      sm: "sp-select--sm",
      lg: "sp-select--lg",
    },
  },
});

/**
 * Select — accessible listbox popup with keyboard navigation (arrows,
 * Home/End, Enter/Space, typeahead). Positions itself with the popper
 * primitive and closes on outside click / Escape.
 */
export function Select(props: SelectProps): Element {
  const {
    items,
    value,
    onValueChange,
    multiple = false,
    placeholder,
    disabled,
    size,
    class: cls,
    side = "bottom",
    ...rest
  } = props;

  const { state, currentArray, isSelected, hasValue, toggle } = createSelection({
    value: value as any,
    multiple,
    onValueChange: onValueChange as
      | ((value: string | string[]) => void)
      | undefined,
  });
  const menuId = uid("sp-select");
  let popup!: ReturnType<typeof createPopup>;

  const getItems = (): SelectItem[] => readProp(items);
  const isDisabled = (): boolean => Boolean(readProp(disabled));

  const label = (): string => {
    if (multiple) {
      const vals = currentArray();
      if (!vals.length) return placeholder ?? "";
      const labels = vals.map((v) => getItems().find((i) => i.value === v)?.label ?? v);
      return labels.join(", ");
    }
    return getItems().find((i) => i.value === state.read())?.label ?? placeholder ?? "";
  };

  const visibleOptions = (): HTMLElement[] =>
    Array.from(menu.querySelectorAll<HTMLElement>(".sp-select-option")).filter(
      (el) => !el.hasAttribute("data-disabled"),
    );

  const focusIndex = (index: number) => {
    const opts = visibleOptions();
    if (opts.length === 0) {
      menu.focus();
      return;
    }
    const el = opts[((index % opts.length) + opts.length) % opts.length];
    el?.focus();
  };

  const menu = h(
    "ul",
    {
      class: "sp-select-menu sp-scroll-area",
      role: "listbox",
      id: menuId,
      tabindex: "-1",
      "aria-multiselectable": multiple ? "true" : undefined,
    },
    () =>
      getItems().map((item) =>
        h(
          "li",
          {
            role: "option",
            class: "sp-select-option",
            "aria-selected": () => (isSelected(item.value) ? "true" : "false"),
            "data-value": item.value,
            "data-disabled": item.disabled ? "" : undefined,
            tabindex: "-1",
            onclick: (e: MouseEvent) => {
              e.stopPropagation();
              if (item.disabled) return;
              if (multiple) {
                toggle(item.value);
              } else {
                state.write(item.value);
                popup.setOpen(false);
              }
            },
          },
          [
            item.icon != null ? h("span", { class: "sp-select-option-icon" }, item.icon) : null,
            h("span", { class: "sp-select-option-label" }, item.label),
            CHECK_SVG(),
          ],
        ),
      ),
  ) as HTMLElement;

  popup = createPopup({
    trigger: (api) =>
      h(
        "button",
        {
          type: "button",
          class: "sp-select-trigger",
          "aria-haspopup": "listbox",
          "aria-expanded": () => (api.open() ? "true" : "false"),
          "aria-controls": menuId,
          disabled,
          ...rest,
        },
        [
          h("span", {
            class: () =>
              !hasValue() ? "sp-select-value sp-select-placeholder" : "sp-select-value",
            "data-state": () => (!hasValue() ? "placeholder" : "value"),
          }, label),
          CHEVRON_SVG(),
        ],
      ) as HTMLButtonElement,
    content: menu,
    side: side === "top" ? "top" : "bottom",
    sideOffset: 4,
    matchWidth: true,
    toggleOnClick: true,
    canOpen: () => !isDisabled(),
    onKeyDown: (e, api) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!isDisabled()) api.setOpen(true);
      }
    },
    wrap: false,
    setup: () => {
      // Initial focus: selected option, else first enabled.
      const selectedValues = currentArray();
      const list = getItems();
      const selectedAt = list.findIndex((i) => selectedValues.includes(i.value));
      let initial = 0;
      if (selectedAt >= 0) {
        const enabledBefore = list
          .slice(0, selectedAt)
          .filter((i) => !i.disabled).length;
        initial = enabledBefore;
      }
      focusIndex(initial);

      let buffer = "";
      let bufferTimer: ReturnType<typeof setTimeout> | undefined;

      const onKeyDown = (e: KeyboardEvent) => {
        const opts = visibleOptions();
        const current = document.activeElement as HTMLElement | null;
        const idx = current ? opts.indexOf(current) : -1;

        switch (e.key) {
          case "ArrowDown":
            e.preventDefault();
            focusIndex(idx + 1);
            return;
          case "ArrowUp":
            e.preventDefault();
            focusIndex(idx < 0 ? -1 : idx - 1);
            return;
          case "Home":
            e.preventDefault();
            focusIndex(0);
            return;
          case "End":
            e.preventDefault();
            focusIndex(opts.length - 1);
            return;
          case "Enter":
          case " ": {
            e.preventDefault();
            const el = idx >= 0 ? opts[idx] : opts[0];
            el?.click();
            return;
          }
          case "Tab":
            popup.setOpen(false);
            return;
        }

        if (e.key.length === 1) {
          buffer += e.key.toLowerCase();
          clearTimeout(bufferTimer);
          bufferTimer = setTimeout(() => (buffer = ""), 400);
          const match = opts.find((el) =>
            (el.textContent ?? "").trim().toLowerCase().startsWith(buffer),
          );
          match?.focus();
        }
      };

      menu.addEventListener("keydown", onKeyDown);
      return () => {
        menu.removeEventListener("keydown", onKeyDown);
        clearTimeout(bufferTimer);
      };
    },
  });

  return h("div", { class: mergeClass(selectStyles({ size }), cls) }, popup.root) as Element;
}
