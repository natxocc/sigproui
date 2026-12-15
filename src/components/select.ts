import { h, signal } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";
import { createPopper } from "../primitives/popper.ts";
import {
  createDismissGuard,
  createDismissLayer,
} from "../primitives/dismissable.ts";
import { createPortal } from "../primitives/portal.ts";

export type SelectSize = "sm" | "default" | "lg";

export interface SelectItem {
  value: string;
  /** String label used for display and typeahead. */
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  items: SelectItem[];
  value?: PropValue<string | string[] | null>;
  onValueChange?(value: string | string[]): void;
  /** Allow selecting multiple values. */
  multiple?: boolean;
  placeholder?: string;
  disabled?: PropValue<boolean>;
  size?: PropValue<SelectSize>;
  class?: PropValue<string>;
  side?: "top" | "bottom";
  [key: string]: unknown;
}

const CHECK_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-select-check",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M20 6 9 17l-5-5" }),
  );

const CHEVRON_SVG = (): Element =>
  h(
    "svg",
    {
      class: "sp-select-chevron",
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m6 9 6 6 6-6" }),
  );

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
    placeholder = "Seleccionar…",
    disabled,
    size,
    class: cls,
    side = "bottom",
    ...rest
  } = props;

  const state = useStateValue<string | string[] | null>(
    value as any,
    multiple ? [] : null,
    onValueChange
      ? (v) => {
          if (multiple) onValueChange(Array.isArray(v) ? v : v == null ? [] : [String(v)]);
          else if (v != null && !Array.isArray(v)) onValueChange(v);
        }
      : undefined,
  );
  const open = signal(false);
  const guard = createDismissGuard();
  const menuId = uid("sp-select");
  let restoreFocus = false;

  const isDisabled = (): boolean =>
    disabled === true || (typeof disabled === "function" && disabled());

  const currentArray = (): string[] => {
    const v = state.read();
    if (Array.isArray(v)) return v;
    return v == null ? [] : [v];
  };
  const isSelected = (val: string): boolean =>
    multiple ? currentArray().includes(val) : state.read() === val;
  const hasValue = (): boolean => (multiple ? currentArray().length > 0 : state.read() != null);

  const label = (): string => {
    if (multiple) {
      const vals = currentArray();
      if (!vals.length) return placeholder;
      const labels = vals.map((v) => items.find((i) => i.value === v)?.label ?? v);
      return labels.join(", ");
    }
    return items.find((i) => i.value === state.read())?.label ?? placeholder;
  };

  const trigger = h(
    "button",
    {
      type: "button",
      class: "sp-select-trigger",
      "aria-haspopup": "listbox",
      "aria-expanded": () => (open() ? "true" : "false"),
      "aria-controls": menuId,
      disabled,
      ...rest,
      onclick: () => {
        if (guard.recent() || isDisabled()) return;
        open(!open());
      },
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (!isDisabled()) open(true);
        }
      },
    },
    [
      h("span", {
        class: () =>
          !hasValue() ? "sp-select-value sp-select-placeholder" : "sp-select-value",
        "data-state": () => (!hasValue() ? "placeholder" : "value"),
      }, label),
      CHEVRON_SVG(),
    ],
  ) as HTMLButtonElement;

  const root = h("div", { class: mergeClass(selectStyles({ size }), cls) }, trigger) as Element;

  const visibleOptions = (menu: HTMLElement): HTMLElement[] =>
    Array.from(menu.querySelectorAll<HTMLElement>(".sp-select-option")).filter(
      (el) => !el.hasAttribute("data-disabled"),
    );

  const focusIndex = (menu: HTMLElement, index: number) => {
    const opts = visibleOptions(menu);
    if (opts.length === 0) {
      menu.focus();
      return;
    }
    const el = opts[((index % opts.length) + opts.length) % opts.length];
    el?.focus();
  };

  const menuSizeClass = (): string => {
    const s = typeof size === "function" ? (size as () => unknown)() : size;
    return s === "sm" ? "sp-select-menu--sm" : s === "lg" ? "sp-select-menu--lg" : "";
  };

  const menu = h(
    "ul",
    {
      class: cn("sp-select-menu", menuSizeClass()),
      role: "listbox",
      id: menuId,
      tabindex: "-1",
      "aria-multiselectable": multiple ? "true" : undefined,
    },
    items.map((item) =>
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
              const cur = currentArray();
              const next = cur.includes(item.value)
                ? cur.filter((v) => v !== item.value)
                : [...cur, item.value];
              state.write(next);
            } else {
              state.write(item.value);
              restoreFocus = true;
              open(false);
            }
          },
        },
        [
          h("span", { class: "sp-select-option-label" }, item.label),
          CHECK_SVG(),
        ],
      ),
    ),
  ) as HTMLElement;

  /** Per-open wiring: positioning, dismissal and keyboard navigation. */
  const wireMenu = (menu: HTMLElement): (() => void) => {
    const disposePopper = createPopper(trigger, menu, {
      side: side === "top" ? "top" : "bottom",
      sideOffset: 4,
      matchWidth: true,
    });
    const dismiss = createDismissLayer({
      el: menu,
      onOutside: () => {
        guard.mark();
        open(false);
      },
      onEscape: () => {
        restoreFocus = true;
        open(false);
      },
    });

    // Initial focus: selected option, else first enabled.
    const selectedValues = currentArray();
    const selectedAt = items.findIndex((i) => selectedValues.includes(i.value));
    let initial = 0;
    if (selectedAt >= 0) {
      const enabledBefore = items
        .slice(0, selectedAt)
        .filter((i) => !i.disabled).length;
      initial = enabledBefore;
    }
    focusIndex(menu, initial);

    let buffer = "";
    let bufferTimer: ReturnType<typeof setTimeout> | undefined;

    const onKeyDown = (e: KeyboardEvent) => {
      const opts = visibleOptions(menu);
      const current = document.activeElement as HTMLElement | null;
      const idx = current ? opts.indexOf(current) : -1;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          focusIndex(menu, idx + 1);
          return;
        case "ArrowUp":
          e.preventDefault();
          focusIndex(menu, idx < 0 ? -1 : idx - 1);
          return;
        case "Home":
          e.preventDefault();
          focusIndex(menu, 0);
          return;
        case "End":
          e.preventDefault();
          focusIndex(menu, opts.length - 1);
          return;
        case "Enter":
        case " ": {
          e.preventDefault();
          const el = idx >= 0 ? opts[idx] : opts[0];
          el?.click();
          return;
        }
        case "Tab":
          restoreFocus = true;
          open(false);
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
      dismiss();
      disposePopper();
      if (restoreFocus) {
        restoreFocus = false;
        trigger.focus();
      }
    };
  };

  const disposePortal = createPortal({
    open,
    content: menu,
    onOpen: wireMenu,
  });

  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(disposePortal);

  return root;
}
