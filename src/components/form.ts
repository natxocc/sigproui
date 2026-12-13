import { h } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface FormProps {
  title?: Child;
  description?: Child;
  /** Buttons/actions rendered at the bottom right. */
  actions?: Child | Child[];
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Form — semantic form wrapper with a header, body and action row.
 * Compose fields with Field / FieldGroup inside it.
 */
export function Form(props: FormProps = {}, ...children: Child[]): Element {
  const { title, description, actions, class: cls, ...rest } = props;

  return h("form", { ...rest, class: mergeClass("sp-form", cls) }, [
    title || description
      ? h("div", { class: "sp-form-header" }, [
          title ? h("h3", { class: "sp-form-title" }, title) : null,
          description
            ? h("p", { class: "sp-form-description" }, description)
            : null,
        ])
      : null,
    h("div", { class: "sp-form-body" }, children),
    actions ? h("div", { class: "sp-form-actions" }, actions) : null,
  ]);
}
