import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { t } from "../lang/index.ts";
import { useStateValue } from "../core/state.ts";

export type InputOTPMode = "numeric" | "alpha" | "alphanumeric";

export interface InputOTPProps {
  /** Number of slots (default 6). */
  length?: number;
  value?: PropValue<string>;
  onValueChange?: (value: string) => void;
  disabled?: PropValue<boolean>;
  /** Allowed characters: numeric (default), alpha, or alphanumeric. */
  mode?: InputOTPMode;
  /** Render a dash after this slot index (1-based). */
  separatorAfter?: number;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * InputOTP — one-time-code input. Auto-advances, supports Backspace navigation
 * and pasting a whole code.
 */
export function InputOTP(props: InputOTPProps = {}): Element {
  const {
    length = 6,
    value,
    onValueChange,
    disabled,
    mode = "numeric",
    separatorAfter,
    class: cls,
    ...rest
  } = props;

  const clean = (text: string): string => {
    const pattern =
      mode === "alpha"
        ? /[^a-zA-Z]/g
        : mode === "alphanumeric"
          ? /[^a-zA-Z0-9]/g
          : /\D/g;
    return text.replace(pattern, "");
  };
  const inputMode = mode === "numeric" ? "numeric" : "text";

  const state = useStateValue<string>(value, "", onValueChange);
  const inputs: HTMLInputElement[] = [];

  const readAll = (): string => inputs.map((i) => i.value).join("");
  const commit = (): void => state.write(readAll());
  const focusAt = (i: number): void => {
    inputs[Math.min(Math.max(i, 0), length - 1)]?.focus();
  };

  const nodes: Child[] = [];

  for (let i = 0; i < length; i++) {
    const input = h("input", {
      class: "sp-otp-slot",
      type: "text",
      inputmode: inputMode,
      autocomplete: "one-time-code",
      maxlength: "1",
      "aria-label": () => t("sp.otpChar", { index: i + 1, total: length })(),
      disabled,
      value: () => state.read()[i] ?? "",
      oninput: (e: Event) => {
        const el = e.target as HTMLInputElement;
        el.value = clean(el.value).slice(0, 1);
        commit();
        if (el.value) focusAt(i + 1);
      },
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "Backspace" && !inputs[i]?.value) {
          e.preventDefault();
          const prev = inputs[i - 1];
          if (prev) {
            prev.value = "";
            commit();
            focusAt(i - 1);
          }
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          focusAt(i - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          focusAt(i + 1);
        }
      },
      onpaste: (e: ClipboardEvent) => {
        e.preventDefault();
        const text = clean(e.clipboardData?.getData("text") ?? "").slice(
          0,
          length - i,
        );
        [...text].forEach((ch, k) => {
          const target = inputs[i + k];
          if (target) target.value = ch;
        });
        commit();
        focusAt(i + text.length);
      },
    }) as HTMLInputElement;

    nodes.push(input);
    inputs.push(input);

    if (separatorAfter && i === separatorAfter - 1 && i !== length - 1) {
      nodes.push(h("span", { class: "sp-otp-separator", "aria-hidden": "true" }, "-"));
    }
  }

  return h(
    "div",
    { ...rest, class: mergeClass("sp-otp", cls) },
    nodes,
  );
}
