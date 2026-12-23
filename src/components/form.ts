import { h } from "ignajs";
import type { Child, PropValue } from "ignajs";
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

  return h("form", { ...rest, class: mergeClass("ig-form", cls) }, [
    title || description
      ? h("div", { class: "ig-form-header" }, [
          title ? h("h3", { class: "ig-form-title" }, title) : null,
          description
            ? h("p", { class: "ig-form-description" }, description)
            : null,
        ])
      : null,
    h("div", { class: "ig-form-body" }, children),
    actions ? h("div", { class: "ig-form-actions" }, actions) : null,
  ]);
}
