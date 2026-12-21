import { h } from "@natxocc/sigpro";
import { t } from "../lang/index.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { flattenChildren } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";

export interface SidebarItem {
  label: Child;
  href?: string;
  icon?: Child;
  active?: boolean;
}

export interface SidebarProps {
  items: SidebarItem[];
  header?: Child;
  footer?: Child;
  collapsed?: PropValue<boolean>;
  onCollapsedChange?: (collapsed: boolean) => void;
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
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<boolean>(collapsed, false, onCollapsedChange);

  return h("div", { ...rest, class: mergeClass("sp-sidebar-layout", cls) }, [
    h(
      "aside",
      {
        class: "sp-sidebar",
        "data-state": () => (state.read() ? "collapsed" : "expanded"),
      },
      [
        h("div", { class: "sp-sidebar-header" }, [
          h("div", { class: "sp-sidebar-brand" }, header),
          h(
            "button",
            {
              type: "button",
              class: "sp-sidebar-toggle",
              "aria-label": t("sp.toggleSidebar"),
              "aria-expanded": () => (state.read() ? "false" : "true"),
              onclick: () => state.write(!state.read()),
            },
            "☰",
          ),
        ]),
        h(
          "nav",
          { class: "sp-sidebar-nav" },
          h(
            "ul",
            { class: "sp-sidebar-list" },
            items.map((item) =>
              h(
                "li",
                {},
                h(
                  item.href ? "a" : "button",
                  {
                    ...(item.href
                      ? { href: item.href }
                      : { type: "button" }),
                    class: cn("sp-sidebar-item", item.active && "is-active"),
                  },
                  [
                    item.icon
                      ? h("span", { class: "sp-sidebar-icon" }, item.icon)
                      : null,
                    h("span", { class: "sp-sidebar-label" }, item.label),
                  ],
                ),
              ),
            ),
          ),
        ),
        footer ? h("div", { class: "sp-sidebar-footer" }, footer) : null,
      ],
    ),
    h("main", { class: "sp-sidebar-main" }, flattenChildren(kids)),
  ]);
}
