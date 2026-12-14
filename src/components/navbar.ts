import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

export interface NavBarProps {
  /** Keeps the bar fixed to the top while scrolling. */
  sticky?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * NavBar — flexible top bar wrapper. Compose it with NavBarBrand,
 * NavBarMenu, NavBarActions, NavBarLink or any other component
 * (NavigationMenu, Button, Avatar, …).
 *
 *   NavBar({},
 *     NavBarBrand({ href: "#" }, "Acme"),
 *     NavBarMenu({}, NavBarLink({ href: "#", active: true }, "Home")),
 *     NavBarActions({}, Button({ size: "sm" }, "Sign in")),
 *   )
 */
export function NavBar(props: NavBarProps = {}, ...children: Child[]): Element {
  const { sticky = false, class: cls, ...rest } = props;
  return h(
    "header",
    {
      ...rest,
      class: mergeClass(cn("sp-navbar", sticky && "sp-navbar--sticky"), cls),
    },
    h("div", { class: "sp-navbar-inner" }, ...children),
  );
}

export interface NavBarBrandProps {
  /** Makes the brand a link. */
  href?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Brand/logo slot for a NavBar. Renders an <a> when `href` is given. */
export function NavBarBrand(
  props: NavBarBrandProps = {},
  ...children: Child[]
): Element {
  const { href, class: cls, ...rest } = props;
  const tag = href ? "a" : "div";
  return h(
    tag,
    {
      ...rest,
      ...(href ? { href } : {}),
      class: mergeClass("sp-navbar-brand", cls),
    },
    ...children,
  );
}

export interface NavBarMenuProps {
  /** Accessible name for the navigation landmark. */
  label?: string;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Menu/links container inside a NavBar. */
export function NavBarMenu(
  props: NavBarMenuProps = {},
  ...children: Child[]
): Element {
  const { label, class: cls, ...rest } = props;
  return h(
    "div",
    {
      ...rest,
      ...(label ? { role: "navigation", "aria-label": label } : {}),
      class: mergeClass("sp-navbar-menu", cls),
    },
    ...children,
  );
}

export interface NavBarActionsProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Right-side actions container inside a NavBar. */
export function NavBarActions(
  props: NavBarActionsProps = {},
  ...children: Child[]
): Element {
  const { class: cls, ...rest } = props;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-navbar-actions", cls) },
    ...children,
  );
}

export interface NavBarLinkProps {
  href?: string;
  active?: PropValue<boolean>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Styled nav link/button for use inside a NavBar. */
export function NavBarLink(
  props: NavBarLinkProps = {},
  ...children: Child[]
): Element {
  const { href, active, class: cls, ...rest } = props;
  const isActive = (): boolean =>
    typeof active === "function" ? (active as () => boolean)() : !!active;
  const tag = href ? "a" : "button";
  return h(
    tag,
    {
      ...rest,
      ...(href ? { href } : { type: "button" }),
      class: mergeClass("sp-navbar-link", cls),
      "aria-current": () => (isActive() ? "page" : undefined),
    },
    ...children,
  );
}
