import { h, signal } from "ignajs";
import { t } from "../lang/index.ts";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import { flattenChildren } from "../core/args.ts";
import { useStateValue } from "../core/state.ts";
import { onCleanup } from "../primitives/dom.ts";

export interface SidebarItem {
  label: Child;
  href?: string;
  icon?: Child;
  active?: PropValue<boolean>;
  disabled?: PropValue<boolean>;
  badge?: Child;
  /** Nested items: renders a collapsible group. Group items have no href. */
  children?: SidebarItem[];
  /** Start expanded. By default a group opens when one of its children is active. */
  defaultOpen?: boolean;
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
  /** Automatically collapse when the viewport is narrower than `collapseBelow`. */
  autoCollapse?: boolean;
  /** Breakpoint used by `autoCollapse` (px). Default 768. */
  collapseBelow?: number;
  /** Called when any enabled item is activated. */
  onSelect?: (item: SidebarItem, index: number, event: MouseEvent) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const CARET = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "14",
      height: "14",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      class: "ig-sidebar-caret",
    },
    [h("path", { d: "m6 9 6 6 6-6" })],
  );

/** Sidebar — collapsible navigation layout with nested groups and header/footer slots. */
export function Sidebar(props: SidebarProps, ...kids: Child[]): Element {
  const {
    items,
    header,
    footer,
    collapsed,
    onCollapsedChange,
    autoCollapse = false,
    collapseBelow = 768,
    onSelect,
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<boolean>(collapsed, false, onCollapsedChange);
  const expandedGroups = signal<Record<string, boolean>>({});

  const hasActiveDescendant = (item: SidebarItem): boolean => {
    if (readProp(item.active, false)) return true;
    return (item.children ?? []).some((child) => hasActiveDescendant(child));
  };

  const groupOpen = (key: string, item: SidebarItem): boolean => {
    const explicit = expandedGroups()[key];
    if (explicit !== undefined) return explicit;
    if (item.defaultOpen !== undefined) return item.defaultOpen;
    return (item.children ?? []).some((child) => hasActiveDescendant(child));
  };

  const setGroupOpen = (key: string, value: boolean): void => {
    expandedGroups({ ...expandedGroups(), [key]: value });
  };

  const itemActive = (item: SidebarItem): boolean => {
    if (readProp(item.active, false)) return true;
    return (item.children ?? []).some((child) => itemActive(child));
  };

  const renderItem = (item: SidebarItem, index: number, path: string, depth: number): Element => {
    const children = item.children ?? [];
    const isGroup = children.length > 0;
    const active = (): boolean => itemActive(item);
    const disabled = (): boolean => Boolean(readProp(item.disabled, false));
    const open = (): boolean => isGroup && groupOpen(path, item);
    const tag = isGroup ? "button" : item.href ? "a" : "button";

    const activate = (event: MouseEvent): void => {
      if (disabled()) {
        event.preventDefault();
        return;
      }
      if (isGroup) {
        event.preventDefault();
        if (state.read()) {
          state.write(false);
          setGroupOpen(path, true);
        } else {
          setGroupOpen(path, !open());
        }
        item.onSelect?.(event);
        return;
      }
      item.onSelect?.(event);
      onSelect?.(item, index, event);
    };

    const button = h(
      tag,
      {
        ...(item.href && !isGroup ? { href: item.href } : { type: "button" }),
        ...(disabled()
          ? item.href && !isGroup
            ? { "aria-disabled": "true", tabindex: "-1" }
            : { disabled: true }
          : {}),
        class: cn(
          "ig-sidebar-item",
          active() && "is-active",
          disabled() && "is-disabled",
          isGroup && "ig-sidebar-group-item",
          depth > 0 && "ig-sidebar-subitem",
        ),
        "aria-current": !isGroup && active() ? "page" : undefined,
        "aria-expanded": isGroup ? String(open()) : undefined,
        onclick: activate,
        title: () => (state.read() ? labelText(item.label) : undefined),
      },
      [
        item.icon ? h("span", { class: "ig-sidebar-icon" }, item.icon) : null,
        h("span", { class: "ig-sidebar-label" }, item.label),
        item.badge != null && item.badge !== false
          ? h("span", { class: "ig-sidebar-badge" }, item.badge)
          : null,
        isGroup ? h("span", { class: "ig-sidebar-caret-slot" }, CARET()) : null,
      ],
    );

    return h(
      "li",
      {
        class: cn("ig-sidebar-entry", isGroup && "ig-sidebar-entry--group", open() && "is-open"),
      },
      [
        button,
        isGroup
          ? h(
              "ul",
              {
                class: "ig-sidebar-sublist",
                hidden: () => !open() || state.read(),
              },
              () =>
                state.read() || !open()
                  ? []
                  : children.map((child, childIndex) =>
                      renderItem(child, childIndex, `${path}.${childIndex}`, depth + 1),
                    ),
            )
          : null,
      ],
    );
  };

  const layout = h(
    "div",
    { ...rest, class: mergeClass("ig-sidebar-layout", cls) },
    [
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
              readProp(items, []).map((item, index) => renderItem(item, index, String(index), 0)),
            ),
          ),
          footer ? h("div", { class: "ig-sidebar-footer" }, footer) : null,
        ],
      ),
      h("main", { class: "ig-sidebar-main" }, flattenChildren(kids)),
    ],
  ) as Element & { _cln?: (() => void)[] };

  if (autoCollapse && typeof window !== "undefined" && typeof window.matchMedia === "function") {
    const media = window.matchMedia(`(max-width: ${collapseBelow}px)`);
    const apply = (matches: boolean) => {
      state.write(matches);
    };
    apply(media.matches);
    const onChange = (event: MediaQueryListEvent) => apply(event.matches);
    media.addEventListener("change", onChange);
    onCleanup(layout, () => media.removeEventListener("change", onChange));
  }

  return layout;
}

function labelText(label: Child): string | undefined {
  if (typeof label === "string" || typeof label === "number") return String(label);
  return undefined;
}
