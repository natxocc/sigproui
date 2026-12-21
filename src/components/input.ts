import { h, signal } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { t } from "../lang/index.ts";
import { Icon } from "./icon.ts";

const inputStyles = cva("sp-input", {
  variants: {
    size: {
      sm: "sp-input--sm",
      lg: "sp-input--lg",
    },
  },
});

export type InputSize = "sm" | "default" | "lg";

export interface InputProps {
  class?: PropValue<string>;
  /** Marks the input as invalid (styles + aria-invalid). */
  invalid?: PropValue<boolean>;
  size?: PropValue<InputSize>;
  type?: string;
  /** Leading icon/content (e.g. search icon). */
  icon?: Child;
  /** Show password visibility toggle when type="password". Default true. */
  passwordToggle?: boolean;
  [key: string]: unknown;
}

const SEARCH = (): Element => Icon({ name: "search", size: 16 });
const EYE = (): Element => Icon({ name: "eye", size: 16 });
const EYE_OFF = (): Element => Icon({ name: "eye-off", size: 16 });

/** Input — self-styling text input. */
export function Input(props: InputProps = {}): Element {
  const { class: cls, size, invalid, type, icon, passwordToggle = true, ...rest } = props;
  const ariaInvalid =
    typeof invalid === "function"
      ? () => (invalid() ? "true" : null)
      : invalid
        ? "true"
        : null;
  const isPassword = type === "password";
  const show = signal(false);
  const leading = icon !== undefined ? icon : (type === "search" ? SEARCH() : null);
  const inputType = () => (isPassword && passwordToggle ? (show() ? "text" : "password") : type);
  const hasWrap = !!leading || (isPassword && passwordToggle);

  const input = h("input", {
    ...rest,
    type: isPassword && passwordToggle ? inputType : type,
    class: mergeClass(inputStyles({ size }), hasWrap ? "sp-input--inner" : cls),
    "aria-invalid": ariaInvalid,
  });

  if (!hasWrap) return input as Element;

  return h("div", { class: mergeClass(() => {
    const sz = readProp(size);
    return ["sp-input-wrap", sz === "sm" ? "sp-input-wrap--sm" : sz === "lg" ? "sp-input-wrap--lg" : ""].filter(Boolean).join(" ");
  }, cls) }, [
    leading ? h("span", { class: "sp-input-icon" }, leading) : null,
    input,
    isPassword && passwordToggle
      ? h("button", {
          type: "button",
          class: "sp-input-toggle",
          "aria-label": () => (show() ? t("sp.hidePassword")() : t("sp.showPassword")()),
          onclick: () => show(!show()),
        }, () => (show() ? EYE_OFF() : EYE()))
      : null,
  ]) as Element;
}

export interface TextareaProps {
  size?: PropValue<InputSize>;
  class?: PropValue<string>;
  invalid?: PropValue<boolean>;
  rows?: number;
  [key: string]: unknown;
}

/** Textarea — self-styling multiline input. */
export function Textarea(props: TextareaProps = {}): Element {
  const { class: cls, invalid, rows, size, ...rest } = props;
  const ariaInvalid =
    typeof invalid === "function"
      ? () => (invalid() ? "true" : null)
      : invalid
        ? "true"
        : null;
  return h("textarea", {
    rows: rows ?? 3,
    ...rest,
    class: mergeClass(
      () => {
        const s = readProp(size);
        return ["sp-textarea", s === "sm" ? "sp-textarea--sm" : s === "lg" ? "sp-textarea--lg" : ""]
          .filter(Boolean)
          .join(" ");
      },
      cls,
    ),
    "aria-invalid": ariaInvalid,
  });
}
