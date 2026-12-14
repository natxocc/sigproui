import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";

export interface NavBarProps {
  /** Content on the left. */
  start?: Child | Child[];
  /** Content in the middle. */
  center?: Child | Child[];
  /** Content on the right. */
  end?: Child | Child[];
  /** Keeps the bar fixed to the top while scrolling. */
  sticky?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * NavBar — flexible top bar wrapper.
 *
 *   NavBar({
 *     start: [Button(...), "Logo"],
 *     center: [NavigationMenu(...)],
 *     end: [Avatar(...), Button(...)],
 *   })
 */
export function NavBar(props: NavBarProps = {}): Element {
  const { start, center, end, sticky = false, class: cls, ...rest } = props;
  return h(
    "header",
    {
      ...rest,
      class: mergeClass(cn("sp-navbar", sticky && "sp-navbar--sticky"), cls),
    },
    h("div", { class: "sp-navbar-inner" }, [
      start != null
        ? h("div", { class: "sp-navbar-start" }, start)
        : null,
      center != null
        ? h("div", { class: "sp-navbar-center" }, center)
        : null,
      end != null ? h("div", { class: "sp-navbar-end" }, end) : null,
    ]),
  );
}
