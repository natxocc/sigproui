import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface JoinProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Join — visually joins controls/addons into one strip (collapsed borders/radii). */
export function Join(props: JoinProps = {}, ...children: Child[]): Element {
  const { class: cls, ...rest } = props;
  return h("div", { ...rest, class: mergeClass("sp-join", cls) }, children);
}

export interface AddonProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Addon — passive text/icon/unit box for use inside Join. */
export function Addon(props: AddonProps = {}, ...children: Child[]): Element {
  const { class: cls, ...rest } = props;
  return h("span", { ...rest, class: mergeClass("sp-join-addon", cls) }, children);
}
