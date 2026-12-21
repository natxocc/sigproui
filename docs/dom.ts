import { exposeTags } from "@natxocc/sigpro/tags";
import type { Child } from "@natxocc/sigpro";

// Page modules build their examples at import time, so tags must exist first.
exposeTags();

/**
 * Lazy wrappers around SigPro's exposed HTML tags. Lazy so importing this
 * module before `exposeTags()` runs is safe.
 */
type TagFn = (
  props?: Record<string, unknown> | Child,
  ...children: Child[]
) => Element;

const tag =
  (name: string): TagFn =>
  (props?, ...children) => {
    const fn = (window as unknown as Record<string, TagFn | undefined>)[name];
    if (!fn) throw new Error(`HTML tag "${name}" is not exposed`);
    return fn(props as never, ...children);
  };

export const div = tag("div");
export const span = tag("span");
export const p = tag("p");
export const pre = tag("pre");
export const code = tag("code");
export const button = tag("button");
export const label = tag("label");
export const select = tag("select");
export const option = tag("option");
export const table = tag("table");
export const thead = tag("thead");
export const tbody = tag("tbody");
export const tr = tag("tr");
export const th = tag("th");
export const td = tag("td");
export const ul = tag("ul");
export const li = tag("li");
export const a = tag("a");
export const h2 = tag("h2");
export const h3 = tag("h3");
export const h4 = tag("h4");
export const header = tag("header");
export const aside = tag("aside");
export const main = tag("main");
export const section = tag("section");
export const small = tag("small");
export const input = tag("input");
