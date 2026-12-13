import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface KbdProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Kbd — keyboard key or shortcut hint. */
export function Kbd(props: KbdProps = {}, ...children: Child[]): Element {
  const { class: cls, ...rest } = props;
  return h("kbd", { ...rest, class: mergeClass("sp-kbd", cls) }, children);
}
