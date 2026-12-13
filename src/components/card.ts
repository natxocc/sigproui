import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface CardProps {
  title?: Child;
  description?: Child;
  /** Main body. Ignored when positional children are provided. */
  content?: Child | Child[];
  footer?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Card — surface container with optional header, body and footer. */
export function Card(props: CardProps = {}, ...children: Child[]): Element {
  const { title, description, content, footer, class: cls, ...rest } = props;

  const header =
    title || description
      ? h("div", { class: "sp-card-header" }, [
          title ? h("h3", { class: "sp-card-title" }, title) : null,
          description
            ? h("p", { class: "sp-card-description" }, description)
            : null,
        ])
      : null;

  const body = content ?? children;

  return h("div", { ...rest, class: mergeClass("sp-card", cls) }, [
    header,
    h("div", { class: "sp-card-content" }, body),
    footer ? h("div", { class: "sp-card-footer" }, footer) : null,
  ]);
}
