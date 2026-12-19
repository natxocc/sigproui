import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface TypingIndicatorProps {
  /** Optional text after the dots ("Ana is typing…"). */
  children?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Positional children win; `children` passed via props is the fallback. */
const contentOf = (positional: Child[], fromProps: Child | Child[] | undefined): Child | Child[] =>
  positional.length > 0 ? positional : (fromProps ?? []);

/**
 * TypingIndicator — three bouncing dots with an optional label, for chat
 * "someone is typing…" rows. Announced politely to assistive tech via
 * `role="status"`.
 *
 *   TypingIndicator("Ana is typing…")
 */
export function TypingIndicator(props: TypingIndicatorProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as TypingIndicatorProps; }
  const { children: propChildren, class: cls, ...rest } = props as TypingIndicatorProps;

  return h(
    "span",
    { ...rest, class: mergeClass("sp-typing", cls), role: "status" },
    [
      h("span", { class: "sp-typing-dots", "aria-hidden": "true" }, [
        h("span", { class: "sp-typing-dot" }),
        h("span", { class: "sp-typing-dot" }),
        h("span", { class: "sp-typing-dot" }),
      ]),
      contentOf(children, propChildren),
    ],
  );
}