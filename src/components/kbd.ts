import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface KbdProps {
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Kbd — keyboard key or shortcut hint. */
export function Kbd(props: KbdProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as KbdProps; }
  const { class: cls, ...rest } = props as KbdProps;
  return h("kbd", { ...rest, class: mergeClass("ig-kbd", cls) }, children);
}
