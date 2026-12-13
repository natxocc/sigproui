import { effect, h, signal, unmount } from "sigpro";
import type { PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";
import { createPopper } from "../primitives/popper.ts";
import {
  createDismissGuard,
  createDismissLayer,
} from "../primitives/dismissable.ts";
import { animateIn, animateOut, type AnimationHandle } from "../primitives/animation.ts";

export interface SelectItem {
  value: string;
  /** String label used for display and typeahead. */
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  items: SelectItem[];
  value?: PropValue<string | null>;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: PropValue<boolean>;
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
    placeholder = "Seleccionar…",
    disabled,
    class: cls,
    side = "bottom",
    ...rest
  } = props;

  const state = useStateValue<string | null>(
    value,
    null,
    onValueChange ? (v) => v != null && onValueChange(v) : undefined,
  );
  const open = signal(false);
  const guard = createDismissGuard();
  const menuId = uid("sp-select");
  let restoreFocus = false;

  const isDisabled = (): boolean =>
    disabled === true || (typeof disabled === "function" && disabled());

  const label = (): string =>
    items.find((i) => i.value === state.read())?.label ?? placeholder;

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
          state.read() == null ? "sp-select-value sp-select-placeholder" : "sp-select-value",
        "data-state": () => (state.read() == null ? "placeholder" : "value"),
      }, label),
      CHEVRON_SVG(),
    ],
  ) as HTMLButtonElement;

  const root = h("div", { class: mergeClass("sp-select-root", cls) }, trigger) as Element;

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

  let exiting: { menu: HTMLElement; handle: AnimationHandle } | null = null;
  let disposed = false;

  const stop = effect(() => {
    if (!open()) return;

    if (exiting) {
      exiting.handle.cancel();
      exiting.menu.remove();
      exiting = null;
    }

    const menu = h(
      "ul",
      { class: "sp-select-menu", role: "listbox", id: menuId, tabindex: "-1" },
      items.map((item) =>
        h(
          "li",
          {
            role: "option",
            class: "sp-select-option",
            "aria-selected": state.read() === item.value ? "true" : "false",
            "data-value": item.value,
            "data-disabled": item.disabled ? "" : undefined,
            tabindex: "-1",
            onclick: () => {
              if (item.disabled) return;
              state.write(item.value);
              restoreFocus = true;
              open(false);
            },
          },
          [
            h("span", { class: "sp-select-option-label" }, item.label),
            state.read() === item.value ? CHECK_SVG() : null,
          ],
        ),
      ),
    ) as HTMLElement;

    document.body.appendChild(menu);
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
    const selectedAt = items.findIndex((i) => i.value === state.read());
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
    animateIn(menu, "popup");

    return () => {
      menu.removeEventListener("keydown", onKeyDown);
      clearTimeout(bufferTimer);
      dismiss();
      disposePopper();
      if (disposed) {
        unmount(menu);
        return;
      }
      const handle = animateOut(menu, () => unmount(menu), "popup");
      exiting = { menu, handle };
      if (restoreFocus) {
        restoreFocus = false;
        trigger.focus();
      }
    };
  });

  const cln = ((root as unknown as { _cln?: (() => void)[] })._cln ??= []);
  cln.push(() => {
    disposed = true;
    exiting?.handle.cancel();
    exiting?.menu.remove();
    exiting = null;
    stop();
  });

  return root;
}
