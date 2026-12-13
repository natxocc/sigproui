import { effect, h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { uid } from "../primitives/dom.ts";
import { createDismissLayer } from "../primitives/dismissable.ts";

export interface NavBarItem {
  label: string;
  href?: string;
  active?: PropValue<boolean>;
  onClick?: () => void;
}

export interface NavBarProps {
  /** Brand/logo content. */
  brand?: Child;
  /** Makes the brand a link. */
  brandHref?: string;
  items?: NavBarItem[];
  /** Right-side actions (buttons, avatar, theme toggle…). */
  actions?: Child | Child[];
  /** Keeps the bar fixed to the top while scrolling. */
  sticky?: boolean;
  /** Accessible name for the navigation landmark. */
  label?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const MENU_SVG = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "aria-hidden": "true",
    },
    [
      h("path", { d: "M4 6h16" }),
      h("path", { d: "M4 12h16" }),
      h("path", { d: "M4 18h16" }),
    ],
  );

const CLOSE_SVG = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "aria-hidden": "true",
    },
    [h("path", { d: "M18 6 6 18" }), h("path", { d: "m6 6 12 12" })],
  );

/**
 * NavBar — top navigation bar with brand, links and actions. Below 768px the
 * links collapse into a dropdown panel toggled by a hamburger button.
 */
export function NavBar(props: NavBarProps = {}): Element {
  const {
    brand,
    brandHref,
    items = [],
    actions,
    sticky = false,
    label = "Principal",
    class: cls,
    ...rest
  } = props;

  const open = signal(false);
  const mobileId = uid("sp-navbar-mobile");
  const hasItems = items.length > 0;

  const isActive = (item: NavBarItem): boolean => {
    const value = item.active;
    return typeof value === "function" ? value() : !!value;
  };

  const link = (item: NavBarItem, mobile = false): Element => {
    const attributes = {
      class: cn("sp-navbar-link", mobile && "sp-navbar-link--mobile"),
      "aria-current": () => (isActive(item) ? "page" : undefined),
      onclick: () => {
        item.onClick?.();
        open(false);
      },
    };

    return item.href
      ? h("a", { ...attributes, href: item.href }, item.label)
      : h("button", { ...attributes, type: "button" }, item.label);
  };

  const brandNode = brand
    ? brandHref
      ? h("a", { class: "sp-navbar-brand", href: brandHref }, brand)
      : h("div", { class: "sp-navbar-brand" }, brand)
    : null;

  const desktopMenu = hasItems
    ? h(
        "nav",
        { class: "sp-navbar-menu", "aria-label": label },
        items.map((item) => link(item)),
      )
    : null;

  const mobileMenu = hasItems
    ? h(
        "nav",
        {
          id: mobileId,
          class: "sp-navbar-mobile",
          "aria-label": label,
          "data-open": () => (open() ? "true" : "false"),
          inert: () => !open(),
        },
        h(
          "div",
          { class: "sp-navbar-mobile-inner" },
          items.map((item) => link(item, true)),
        ),
      )
    : null;

  const toggle = hasItems
    ? h(
        "button",
        {
          type: "button",
          class: "sp-navbar-toggle",
          "aria-label": () => (open() ? "Cerrar menú" : "Abrir menú"),
          "aria-expanded": () => (open() ? "true" : "false"),
          "aria-controls": mobileId,
          onclick: () => open(!open()),
        },
        () => (open() ? CLOSE_SVG() : MENU_SVG()),
      )
    : null;

  const root = h(
    "header",
    {
      ...rest,
      class: mergeClass(
        cn("sp-navbar", sticky && "sp-navbar--sticky"),
        cls,
      ),
    },
    [
      h("div", { class: "sp-navbar-inner" }, [
        brandNode,
        desktopMenu,
        actions ? h("div", { class: "sp-navbar-actions" }, actions) : null,
        toggle,
      ]),
      mobileMenu,
    ],
  ) as HTMLElement;

  // Close the mobile panel on outside click or Escape.
  effect(() => {
    if (!open()) return;
    return createDismissLayer({
      el: root,
      onOutside: () => open(false),
      onEscape: () => open(false),
    });
  });

  // Returning to desktop closes the mobile panel.
  effect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(min-width: 768px)");
    const onChange = (): void => {
      if (media.matches) open(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  });

  return root;
}
