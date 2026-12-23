import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

export interface CardProps {
  title?: Child;
  description?: Child;
  footer?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Card — surface container with optional header, body and footer. */
export function Card(props: CardProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as CardProps; }
  const { title, description, footer, class: cls, ...rest } = props as CardProps;

  const header =
    title || description
      ? h("div", { class: "ig-card-header" }, [
          title ? h("h3", { class: "ig-card-title" }, title) : null,
          description
            ? h("p", { class: "ig-card-description" }, description)
            : null,
        ])
      : null;

  const body = children;

  return h("div", { ...rest, class: mergeClass("ig-card", cls) }, [
    header,
    h("div", { class: "ig-card-content" }, body),
    footer ? h("div", { class: "ig-card-footer" }, footer) : null,
  ]);
}
