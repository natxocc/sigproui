import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface LabelProps {
  class?: PropValue<string>;
  htmlFor?: PropValue<string>;
  [key: string]: unknown;
}

/** Label — self-styling form label. */
export function Label(props: LabelProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as LabelProps; }
  const { class: cls, ...rest } = props as LabelProps;
  return h("label", { ...rest, class: mergeClass("ig-label", cls) }, children);
}
