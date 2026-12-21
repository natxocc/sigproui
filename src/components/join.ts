import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface JoinProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Join — visually joins controls/addons into one strip (collapsed borders/radii). */
export function Join(props: JoinProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as JoinProps; }
  const { class: cls, ...rest } = props as JoinProps;
  return h("div", { ...rest, class: mergeClass("sp-join", cls) }, children);
}

export interface AddonProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Addon — passive text/icon/unit box for use inside Join. */
export function Addon(props: AddonProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as AddonProps; }
  const { class: cls, ...rest } = props as AddonProps;
  return h("span", { ...rest, class: mergeClass("sp-join-addon", cls) }, children);
}
