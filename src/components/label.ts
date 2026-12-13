import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface LabelProps {
  class?: PropValue<string>;
  htmlFor?: PropValue<string>;
  for?: string;
  [key: string]: unknown;
}

/** Label — self-styling form label. */
export function Label(props: LabelProps = {}, ...children: Child[]): Element {
  const { class: cls, ...rest } = props;
  return h("label", { ...rest, class: mergeClass("sp-label", cls) }, children);
}
