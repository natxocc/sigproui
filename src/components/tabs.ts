import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";

export type TabsVariant = "default" | "line";

export interface TabItem {
  value: string;
  label: Child;
  content: Child;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  variant?: PropValue<TabsVariant>;
  value?: PropValue<string>;
  onValueChange?: (value: string) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Tabs — automatic or manual activation, ARIA-wired, roving focus. */
export function Tabs(props: TabsProps): Element {
  const {
    items,
    variant = "default",
    value,
    onValueChange,
    class: cls,
    ...rest
  } = props;
  const first = items[0]?.value ?? "";
  const state = useStateValue<string>(value, first, onValueChange);
  const base = uid("sp-tabs");
  const variantValue = (): TabsVariant =>
    typeof variant === "function" ? variant() : variant;

  const buttons = (): HTMLButtonElement[] =>
    Array.from(
      (list as HTMLElement | undefined)?.querySelectorAll<HTMLButtonElement>(
        ".sp-tabs-trigger",
      ) ?? [],
    );

  const focusAt = (index: number): void => {
    const all = buttons();
    if (all.length === 0) return;
    all[((index % all.length) + all.length) % all.length]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    const all = buttons();
    const idx = all.indexOf(document.activeElement as HTMLButtonElement);
    if (idx < 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      focusAt(idx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      focusAt(idx - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusAt(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusAt(all.length - 1);
    }
  };

  const list = h(
    "div",
    {
      class: () =>
        cn(
          "sp-tabs-list",
          variantValue() === "line" && "sp-tabs-list--line",
        ),
      role: "tablist",
      "data-variant": variantValue,
      onkeydown: onKeyDown,
    },
    items.map((item, i) =>
      h(
        "button",
        {
          type: "button",
          id: `${base}-tab-${i}`,
          class: "sp-tabs-trigger",
          role: "tab",
          disabled: item.disabled,
          "aria-selected": () => (state.read() === item.value ? "true" : "false"),
          "aria-controls": `${base}-panel-${i}`,
          "data-state": () => (state.read() === item.value ? "active" : "inactive"),
          tabindex: () => (state.read() === item.value ? "0" : "-1"),
          onclick: () => state.write(item.value),
        },
        item.label,
      ),
    ),
  );

  const panel = h(
    "div",
    {
      class: "sp-tabs-panel",
      role: "tabpanel",
      tabindex: "0",
      "aria-labelledby": () => {
        const i = items.findIndex((t) => t.value === state.read());
        return `${base}-tab-${i < 0 ? 0 : i}`;
      },
      id: () => {
        const i = items.findIndex((t) => t.value === state.read());
        return `${base}-panel-${i < 0 ? 0 : i}`;
      },
    },
    () => items.find((t) => t.value === state.read())?.content ?? null,
  );

  return h("div", { ...rest, class: mergeClass("sp-tabs", cls) }, [list, panel]);
}
