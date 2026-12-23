import { h } from "ignajs";
import { t } from "../lang/index.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import { flattenChildren } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";

export interface SidebarItem {
  label: Child;
  href?: string;
  icon?: Child;
  active?: PropValue<boolean>;
  disabled?: PropValue<boolean>;
  badge?: Child;
  /** Called on activation (both links and buttons); call `event.preventDefault()`
   * to handle SPA navigation yourself. */
  onSelect?: (event: MouseEvent) => void;
}

export interface SidebarProps {
  items?: PropValue<SidebarItem[]>;
  header?: Child;
  footer?: Child;
  collapsed?: PropValue<boolean>;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Called when any enabled item is activated. */
  onSelect?: (item: SidebarItem, index: number, event: MouseEvent) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Sidebar — collapsible navigation layout with header/footer slots. */
export function Sidebar(props: SidebarProps, ...kids: Child[]): Element {
  const {
    items,
    header,
    footer,
    collapsed,
    onCollapsedChange,
    onSelect,
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<boolean>(collapsed, false, onCollapsedChange);

  return h("div", { ...rest, class: mergeClass("ig-sidebar-layout", cls) }, [
    h(
      "aside",
      {
        class: "ig-sidebar",
        "data-state": () => (state.read() ? "collapsed" : "expanded"),
      },
      [
        h("div", { class: "ig-sidebar-header" }, [
          h("div", { class: "ig-sidebar-brand" }, header),
          h(
            "button",
            {
              type: "button",
              class: "ig-sidebar-toggle",
              "aria-label": t("ig.toggleSidebar"),
              "aria-expanded": () => (state.read() ? "false" : "true"),
              onclick: () => state.write(!state.read()),
            },
            "☰",
          ),
        ]),
        h(
          "nav",
          { class: "ig-sidebar-nav" },
          h("ul", { class: "ig-sidebar-list" }, () =>
            readProp(items, []).map((item, index) => {
              const active = readProp(item.active, false);
              const disabled = readProp(item.disabled, false);
              const tag = item.href ? "a" : "button";
              return h(
                "li",
                {},
                h(
                  tag,
                  {
                    ...(item.href
                      ? { href: item.href }
                      : { type: "button" }),
                    ...(disabled
                      ? item.href
                        ? { "aria-disabled": "true", tabindex: "-1" }
                        : { disabled: true }
                      : {}),
                    class: cn(
                      "ig-sidebar-item",
                      active && "is-active",
                      disabled && "is-disabled",
                    ),
                    "aria-current": active ? "page" : undefined,
                    onclick: (event: MouseEvent) => {
                      if (readProp(item.disabled, false)) {
                        event.preventDefault();
                        return;
                      }
                      item.onSelect?.(event);
                      onSelect?.(item, index, event);
                    },
                  },
                  [
                    item.icon
                      ? h("span", { class: "ig-sidebar-icon" }, item.icon)
                      : null,
                    h("span", { class: "ig-sidebar-label" }, item.label),
                    item.badge != null && item.badge !== false
                      ? h("span", { class: "ig-sidebar-badge" }, item.badge)
                      : null,
                  ],
                ),
              );
            }),
          ),
        ),
        footer ? h("div", { class: "ig-sidebar-footer" }, footer) : null,
      ],
    ),
    h("main", { class: "ig-sidebar-main" }, flattenChildren(kids)),
  ]);
}
