import { effect, h, unmount } from "ignajs";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { useStateValue } from "../core/state.ts";
import { onCleanup, uid } from "../primitives/dom.ts";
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
  /**
   * Keep every opened tab's content mounted and only hide inactive panels.
   * Useful for app workspaces where tabs hold forms, scroll or subscriptions.
   * Default false (only the active content is rendered).
   */
  keepAlive?: PropValue<boolean>;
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
    keepAlive,
    class: cls,
    ...rest
  } = props;
  const getItems = (): TabItem[] =>
    readProp(items);
  const isClosable = (item: TabItem): boolean =>
    item.closable ??
    (readProp(closable) ?? false);
  const first = getItems()[0]?.value ?? "";
  const state = useStateValue<string>(value, first, onValueChange);
  const base = uid("ig-tabs");
  const variantValue = (): TabsVariant =>
    readProp(variant);

  // If the active item disappears (e.g. its tab was closed), fall back to the
  // first enabled one. Removed nodes are unmounted by ignaJS's cleanup, so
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
        ".ig-tabs-trigger",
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
          "ig-tabs-list",
          variantValue() === "line" && "ig-tabs-list--line",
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
            class: "ig-tabs-trigger",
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
                  class: "ig-tabs-close",
                  role: "button",
                  tabindex: "-1",
                  "aria-label":
                    typeof item.label === "string"
                      ? t("ig.closeTabNamed", { name: item.label })
                      : t("ig.closeTab"),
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

  const keepAliveMode = Boolean(readProp(keepAlive, false));
  const panel = keepAliveMode
    ? h("div", { class: "ig-tabs-panels" })
    : h(
        "div",
        {
          class: "ig-tabs-panel",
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

  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass(
        () => cn("ig-tabs", variantValue() === "boxed" && "ig-tabs--boxed"),
        cls,
      ),
    },
    [list, panel],
  );

  if (keepAliveMode) {
    const host = panel as HTMLElement;
    const cache = new Map<string, HTMLElement>();
    effect(() => {
      const items = getItems();
      const active = state.read();
      const ids = new Set(items.map((item) => item.value));
      for (const [value, el] of cache) {
        if (!ids.has(value)) {
          unmount(el);
          cache.delete(value);
        }
      }
      items.forEach((item, index) => {
        let el = cache.get(item.value);
        if (!el) {
          el = h(
            "div",
            { class: "ig-tabs-panel", role: "tabpanel", tabindex: "0" },
            item.content,
          ) as HTMLElement;
          cache.set(item.value, el);
        }
        el.id = `${base}-panel-${index}`;
        el.setAttribute("aria-labelledby", `${base}-tab-${index}`);
        el.hidden = active !== item.value;
        host.appendChild(el);
      });
    });
    onCleanup(root, () => {
      for (const el of cache.values()) unmount(el);
      cache.clear();
    });
  }

  return root;
}
