import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";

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
export function Form(props: FormProps | Child = {}, ...children: Child[]): Element  {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as FormProps; }
  const { title, description, actions, class: cls, ...rest } = props as FormProps;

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
