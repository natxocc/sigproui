import { h, signal } from "ignajs";
import type { PropValue } from "ignajs";
import { cn } from "../core/cn.ts";
import { fold } from "../core/text.ts";
import { useStateValue } from "../core/state.ts";
import { readProp } from "../core/props.ts";
import { Input } from "./input.ts";
import { Button } from "./button.ts";
import { Icon } from "./icon.ts";
import { Tag } from "./tag.ts";
import { t } from "../lang/index.ts";

export interface TokenSuggestion {
  value: string;
  label?: string;
  disabled?: boolean;
}

export interface TokenInputProps {
  /** Selected token values. Getter → controlled, plain array → seed. */
  value?: PropValue<string[]>;
  onValueChange?: (values: string[]) => void;
  /** Autocomplete options shown under the field. */
  suggestions?: PropValue<TokenSuggestion[]>;
  /**
   * Reject invalid tokens. Return `true` to accept, `false` (or an error
   * message) to reject. Defaults to accepting any non-empty value.
   */
  validate?: (value: string) => boolean | string;
  /** Allow free text values that are not in `suggestions`. Default true. */
  creatable?: boolean;
  /** Strings that commit the current text automatically. Default `[",", ";", "\\n"]`. */
  separators?: string[];
  placeholder?: PropValue<string>;
  disabled?: PropValue<boolean>;
  /** Called with the raw query while typing (for remote suggestions). */
  onSearch?: (query: string) => void;
  class?: PropValue<string>;
  id?: string;
  name?: string;
  "aria-label"?: PropValue<string>;
  [key: string]: unknown;
}

const DEFAULT_SEPARATORS = [",", ";", "\n"];

/**
 * TokenInput — chips input with validation, free entry and autocomplete.
 * Used for recipients (To/Cc/Bcc), attendees, labels and filters.
 *
 *   TokenInput({
 *     value: to,
 *     onValueChange: (v) => to(v),
 *     suggestions: contacts.map((c) => ({ value: c.email, label: c.name })),
 *     validate: isMailAddress,
 *     placeholder: "name@example.com",
 *   })
 */
export function TokenInput(props: TokenInputProps): Element {
  const {
    value,
    onValueChange,
    suggestions,
    validate,
    creatable = true,
    separators = DEFAULT_SEPARATORS,
    placeholder,
    disabled,
    onSearch,
    class: cls,
    id,
    name,
    "aria-label": ariaLabel,
    ...rest
  } = props;

  const state = useStateValue<string[]>(value, [], onValueChange);
  const query = signal("");
  const open = signal(false);
  const highlight = signal(0);
  const error = signal("");

  const values = (): string[] => state.read() ?? [];
  const isDisabled = (): boolean => Boolean(readProp(disabled));

  const matches = (): TokenSuggestion[] => {
    const q = fold(query().trim());
    const current = new Set(values());
    const raw = readProp(suggestions, []) ?? [];
    const out: TokenSuggestion[] = [];
    for (const item of raw) {
      if (current.has(item.value)) continue;
      if (q && !fold(item.value).includes(q) && !fold(item.label ?? "").includes(q)) continue;
      out.push(item);
    }
    return out;
  };

  const add = (raw: string, fromSuggestion = false): boolean => {
    const value = raw.trim();
    if (!value || isDisabled()) return false;
    if (values().includes(value)) {
      error("");
      query("");
      return true;
    }
    const check = validate?.(value);
    if (check === false || typeof check === "string") {
      error(typeof check === "string" ? check : t("ig.tokenInvalid")());
      return false;
    }
    if (!creatable && !fromSuggestion) {
      const exact = matches().find((s) => s.value === value || (s.label ?? "") === value);
      if (!exact) {
        error(t("ig.tokenInvalid")());
        return false;
      }
      error("");
      state.write([...values(), exact.value]);
      query("");
      return true;
    }
    error("");
    state.write([...values(), value]);
    query("");
    return true;
  };

  const remove = (index: number): void => {
    if (isDisabled()) return;
    state.write(values().filter((_, i) => i !== index));
  };

  const commitText = (): void => {
    const raw = query().trim();
    if (!raw) return;
    const active = matches();
    if (open() && active.length > 0) {
      const item = active[Math.min(highlight(), active.length - 1)];
      if (item && !item.disabled) {
        add(item.value, true);
        return;
      }
    }
    add(raw);
  };

  const handleInput = (e: Event): void => {
    const el = e.target as HTMLInputElement;
    let text = el.value;
    for (const sep of separators) {
      if (text.includes(sep)) {
        const parts = text.split(sep);
        text = parts.pop() ?? "";
        for (const part of parts) add(part);
        break;
      }
    }
    query(text);
    error("");
    highlight(0);
    open(true);
    onSearch?.(text);
    if (el.value !== text) el.value = text;
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (isDisabled()) return;
    const active = matches();
    if (e.key === "ArrowDown" && open() && active.length) {
      e.preventDefault();
      highlight((highlight() + 1) % active.length);
      return;
    }
    if (e.key === "ArrowUp" && open() && active.length) {
      e.preventDefault();
      highlight((highlight() - 1 + active.length) % active.length);
      return;
    }
    if (e.key === "Enter" || e.key === "Tab") {
      if (!query().trim()) return;
      if (e.key === "Tab" && !open()) return;
      e.preventDefault();
      commitText();
      return;
    }
    if (e.key === "Backspace" && !query() && values().length) {
      e.preventDefault();
      remove(values().length - 1);
      return;
    }
    if (e.key === "Escape") {
      if (query()) {
        e.preventDefault();
        query("");
        error("");
      }
      open(false);
    }
  };

  const activeOptions = (): TokenSuggestion[] => matches().slice(0, 8);

  const field = Input({
    ...rest,
    id,
    name,
    class: "ig-token-input-field",
    value: () => query(),
    disabled: () => isDisabled(),
    placeholder,
    "aria-label": ariaLabel ?? placeholder ?? t("ig.tokenInput"),
    invalid: () => Boolean(error()),
    "aria-expanded": () => (open() && activeOptions().length > 0 ? "true" : "false"),
    role: "combobox",
    autocomplete: "off",
    oninput: handleInput,
    onkeydown: onKeyDown,
    onfocus: () => {
      if (!isDisabled()) open(true);
    },
    onblur: (e: FocusEvent) => {
      const root = (e.currentTarget as HTMLElement).closest(".ig-token-input");
      const next = e.relatedTarget as Node | null;
      if (!next || !root?.contains(next)) {
        open(false);
        if (query().trim() && creatable) commitText();
      }
    },
  });

  const panel = h(
    "div",
    {
      class: "ig-token-panel",
      role: "listbox",
      style: () => (open() && activeOptions().length > 0 ? undefined : { display: "none" }),
    },
    () =>
      activeOptions().map((item, index) =>
        Button({
          variant: "ghost",
          class: () => (highlight() === index ? "ig-token-option is-active" : "ig-token-option"),
          disabled: item.disabled,
          role: "option",
          "aria-selected": highlight() === index ? "true" : "false",
          tabindex: "-1",
          onmousedown: (e: MouseEvent) => e.preventDefault(),
          onclick: () => {
            add(item.value, true);
            open(false);
          },
        }, item.label ? `${item.label} · ${item.value}` : item.value),
      ),
  );

  return h(
    "div",
    {
      class: () => cn("ig-token-input", isDisabled() && "is-disabled", typeof cls === "function" ? cls() : cls),
    },
    [
      h(
        "div",
        {
          class: "ig-token-input-shell",
          onclick: (e: MouseEvent) => {
            if (e.target === e.currentTarget) {
              (e.currentTarget as HTMLElement)
                .querySelector<HTMLInputElement>(".ig-token-input-field")
                ?.focus();
            }
          },
        },
        [
          () =>
            values().map((token, index) =>
              h("span", { class: "ig-token-chip" }, [
                Tag({}, token),
                Button({
                  variant: "ghost",
                  size: "icon",
                  class: "ig-token-remove",
                  disabled: () => isDisabled(),
                  "aria-label": t("ig.removeToken", { value: token }),
                  onclick: () => remove(index),
                }, Icon({ name: "x", size: 12 })),
              ]),
            ),
          h("span", { class: "ig-token-field" }, field),
        ],
      ),
      panel,
      h(
        "span",
        {
          class: "ig-token-error",
          role: "alert",
          style: () => (error() ? undefined : { display: "none" }),
        },
        () => error(),
      ),
    ],
  );
}

/** Split a comma/semicolon-separated string into trimmed tokens. */
export function tokenizeList(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}
