import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface ThemeProps {
  /** Primary color override (any CSS color, e.g. an oklch() value). */
  primary?: PropValue<string>;
  /** Secondary color override. */
  secondary?: PropValue<string>;
  class?: PropValue<string>;
  style?: PropValue<string | Record<string, string>>;
  [key: string]: unknown;
}

/**
 * Theme — scopes design-token overrides to its children.
 * Renders a layout-neutral wrapper (`display: contents`) so only the tokens
 * cascade; the DOM/layout of children is unaffected. Nest Theme() blocks to
 * give each section its own tokens.
 */
export function Theme(props: ThemeProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) {
    children.unshift(props as Child);
    props = {} as ThemeProps;
  }
  const { primary, secondary, class: cls, style: userStyle, ...rest } = props as ThemeProps;

  const themeStyle = (): string | Record<string, string> => {
    const p = typeof primary === "function" ? (primary as () => string | undefined)() : primary;
    const s = typeof secondary === "function" ? (secondary as () => string | undefined)() : secondary;
    const u = typeof userStyle === "function" ? (userStyle as () => string | Record<string, string> | undefined)() : userStyle;
    const vars: Record<string, string> = { display: "contents" };
    if (p) vars["--primary"] = p;
    if (s) vars["--secondary"] = s;
    if (!u) return vars;
    if (typeof u === "string") {
      const extra = [p ? `--primary:${p}` : "", s ? `--secondary:${s}` : ""].filter(Boolean).join(";");
      return `display:contents${extra ? ";" + extra : ""};${u}`;
    }
    return { ...vars, ...(u as Record<string, string>) };
  };

  return h("div", { ...rest, class: mergeClass("sp-theme", cls), style: themeStyle }, children);
}
