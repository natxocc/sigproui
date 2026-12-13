import { h } from "sigpro";
import type { PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";

export interface InputProps {
  class?: PropValue<string>;
  /** Marks the input as invalid (styles + aria-invalid). */
  invalid?: PropValue<boolean>;
  type?: string;
  [key: string]: unknown;
}

/** Input — self-styling text input. */
export function Input(props: InputProps = {}): Element {
  const { class: cls, invalid, ...rest } = props;
  const ariaInvalid =
    typeof invalid === "function"
      ? () => (invalid() ? "true" : null)
      : invalid
        ? "true"
        : null;
  return h("input", {
    ...rest,
    class: mergeClass("sp-input", cls),
    "aria-invalid": ariaInvalid,
  });
}

export interface TextareaProps {
  class?: PropValue<string>;
  invalid?: PropValue<boolean>;
  rows?: number;
  [key: string]: unknown;
}

/** Textarea — self-styling multiline input. */
export function Textarea(props: TextareaProps = {}): Element {
  const { class: cls, invalid, rows, ...rest } = props;
  const ariaInvalid =
    typeof invalid === "function"
      ? () => (invalid() ? "true" : null)
      : invalid
        ? "true"
        : null;
  return h("textarea", {
    rows: rows ?? 3,
    ...rest,
    class: mergeClass("sp-textarea", cls),
    "aria-invalid": ariaInvalid,
  });
}
