import { h, signal } from "sigpro";
import type { Child } from "sigpro";
import { button, code, div, label, option, pre, select, span } from "./dom.ts";

/** One configurable option of a playground. */
export interface PlaygroundOption {
  /** Key passed to the render/code callbacks. */
  id: string;
  /** Visible label, e.g. "Variante". */
  label: string;
  /** Allowed values; `label` defaults to the value itself. */
  values: { value: string; label?: string }[];
  /** Initial value; defaults to the first entry. */
  default?: string;
  /** Short explanation shown under the label. */
  hint?: string;
}

export interface PlaygroundSpec {
  /** Options shown in the right-hand panel. */
  options: PlaygroundOption[];
  /** Builds the live preview for the current option values. */
  render: (values: Record<string, string>) => Child;
  /** Builds the source snippet shown under the preview. */
  code: (values: Record<string, string>) => string;
}

/**
 * Formats a props object as SigPro source, skipping empty/undefined entries.
 *   propsCode({ variant: "outline", size: "sm" })
 *   → `{ variant: "outline", size: "sm" }`
 */
export function propsCode(props: Record<string, unknown>): string {
  const entries = Object.entries(props).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );
  if (entries.length === 0) return "";
  const body = entries
    .map(([key, value]) => {
      const formatted =
        typeof value === "string" && !value.startsWith("() =>")
          ? JSON.stringify(value)
          : String(value);
      const safeKey = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
      return `${safeKey}: ${formatted}`;
    })
    .join(", ");
  return `{ ${body} }`;
}

/**
 * Playground — interactive preview (left) plus option selectors (right) and
 * the resulting source snippet below. Every option change re-renders the
 * preview and regenerates the snippet.
 */
export function Playground(spec: PlaygroundSpec): Element {
  const initial: Record<string, string> = {};
  for (const opt of spec.options) {
    initial[opt.id] = opt.default ?? opt.values[0]?.value ?? "";
  }
  const values = signal<Record<string, string>>(initial);

  const set = (id: string, value: string): void => {
    values({ ...values(), [id]: value });
  };

  const control = (opt: PlaygroundOption): Element => {
    const current = (): string => values()[opt.id] ?? "";
    const chips = opt.values.length <= 4;
    return div({ class: "sp-flex sp-flex-col sp-gap-1" }, [
      label({ class: "playground-label" }, opt.label),
      chips
        ? div(
            { class: "sp-flex sp-flex-wrap sp-gap-1", role: "group", "aria-label": opt.label },
            opt.values.map((value) =>
              button(
                {
                  type: "button",
                  class: () =>
                    `playground-chip${current() === value.value ? " is-active" : ""}`,
                  "aria-pressed": () => (current() === value.value ? "true" : "false"),
                  onclick: () => set(opt.id, value.value),
                },
                value.label ?? value.value,
              ),
            ),
          )
        : select(
            {
              class: "playground-select",
              "aria-label": opt.label,
              onchange: (e: Event) => set(opt.id, (e.target as HTMLSelectElement).value),
            },
            opt.values.map((value) =>
              option(
                { value: value.value, selected: () => current() === value.value },
                value.label ?? value.value,
              ),
            ),
          ),
      opt.hint ? span({ class: "playground-hint" }, opt.hint) : null,
    ]);
  };

  return div({ class: "playground sp-mt-3" }, [
    div({ class: "playground-main sp-grid" }, [
      div(
        { class: "sp-flex sp-flex-col sp-items-start sp-justify-center sp-gap-4 sp-min-h-36 sp-px-6 sp-py-8" },
        () => spec.render(values()),
      ),
      div({ class: "playground-controls sp-flex sp-flex-col sp-gap-4 sp-p-4" }, [
        span({ class: "playground-controls-title" }, "Opciones"),
        ...spec.options.map(control),
      ]),
    ]),
    pre(
      { class: "playground-code" },
      code({}, () => spec.code(values())),
    ),
  ]);
}
