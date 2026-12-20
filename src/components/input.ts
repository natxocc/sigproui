import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { t } from "../lang/index.ts";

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

const SEARCH = () => h("svg", {viewBox:"0 0 24 24",width:"16",height:"16",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, [
  h("circle",{cx:"11",cy:"11",r:"8"}),
  h("path",{d:"m21 21-4.3-4.3"}),
]);
const EYE = () => h("svg", {viewBox:"0 0 24 24",width:"16",height:"16",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, [
  h("path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}),
  h("circle",{cx:"12",cy:"12",r:"3"}),
]);
const EYE_OFF = () => h("svg", {viewBox:"0 0 24 24",width:"16",height:"16",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}, [
  h("path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"}),
  h("path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242"}),
  h("path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"}),
  h("path",{d:"m2 2 20 20"}),
]);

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
    const sz = typeof size === "function" ? (size as any)() : size;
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
        const s = typeof size === "function" ? (size as () => InputSize | undefined)() : size;
        return ["sp-textarea", s === "sm" ? "sp-textarea--sm" : s === "lg" ? "sp-textarea--lg" : ""]
          .filter(Boolean)
          .join(" ");
      },
      cls,
    ),
    "aria-invalid": ariaInvalid,
  });
}
