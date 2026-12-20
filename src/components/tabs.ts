import { effect, h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { uid } from "../primitives/dom.ts";
import { t } from "../lang/index.ts";

export type TabsVariant = "default" | "line" | "boxed";

export interface TabItem {
  value: string;
  label: Child;
  content: Child;
  disabled?: boolean;
  /** Show a close button on this tab; defaults to TabsProps.closable. */
  closable?: boolean;
}

export interface TabsProps {
  items: PropValue<TabItem[]>;
  variant?: PropValue<TabsVariant>;
  value?: PropValue<string>;
  onValueChange?: (value: string) => void;
  /** Show a close button on every tab (per-item `closable` overrides it). */
  closable?: PropValue<boolean>;
  /** Called when a tab's close button is pressed; remove the item yourself. */
  onClose?: (value: string) => void;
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
    closable,
    onClose,
    class: cls,
    ...rest
  } = props;
  const getItems = (): TabItem[] =>
    typeof items === "function" ? (items as () => TabItem[])() : items;
  const isClosable = (item: TabItem): boolean =>
    item.closable ??
    (typeof closable === "function" ? closable() : (closable ?? false));
  const first = getItems()[0]?.value ?? "";
  const state = useStateValue<string>(value, first, onValueChange);
  const base = uid("sp-tabs");
  const variantValue = (): TabsVariant =>
    typeof variant === "function" ? variant() : variant;

  // If the active item disappears (e.g. its tab was closed), fall back to the
  // first enabled one. Removed nodes are unmounted by SigPro's cleanup, so
  // their effects/scopes are disposed — no leaked subscriptions.
  effect(() => {
    const list = getItems();
    if (list.length === 0) {
      if (state.read() !== "") state.write("");
      return;
    }
    if (!list.some((t) => t.value === state.read())) {
      const next = list.find((t) => !t.disabled) ?? list[0]!;
      state.write(next.value);
    }
  });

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
    () =>
      getItems().map((item, i) =>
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
          [
            item.label,
            isClosable(item) &&
              h(
                "span",
                {
                  class: "sp-tabs-close",
                  role: "button",
                  tabindex: "-1",
                  "aria-label":
                    typeof item.label === "string"
                      ? t("sp.closeTabNamed", { name: item.label })
                      : t("sp.closeTab"),
                  onclick: (e: MouseEvent) => {
                    e.stopPropagation();
                    if (!item.disabled) onClose?.(item.value);
                  },
                },
                "×",
              ),
          ],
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
        const i = getItems().findIndex((t) => t.value === state.read());
        return `${base}-tab-${i < 0 ? 0 : i}`;
      },
      id: () => {
        const i = getItems().findIndex((t) => t.value === state.read());
        return `${base}-panel-${i < 0 ? 0 : i}`;
      },
    },
    () => getItems().find((t) => t.value === state.read())?.content ?? null,
  );

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        () => cn("sp-tabs", variantValue() === "boxed" && "sp-tabs--boxed"),
        cls,
      ),
    },
    [list, panel],
  );
}
