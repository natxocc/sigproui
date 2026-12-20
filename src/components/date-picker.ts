import { effect, h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { createDismissGuard } from "../primitives/dismissable.ts";
import { createFloating } from "../primitives/floating.ts";
import { Calendar, CalendarRange, sameRange, type DateRange, type WeekStart } from "./calendar.ts";
import { locale as appLocale, t } from "../lang/index.ts";

const CALENDAR_SVG = (): Element =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "16",
      height: "16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [
      h("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }),
      h("path", { d: "M16 2v4" }),
      h("path", { d: "M8 2v4" }),
      h("path", { d: "M3 10h18" }),
    ],
  );

const formatDate = (d: Date, locale?: string, withTime = false): string =>
  new Intl.DateTimeFormat(
    locale ?? appLocale(),
    withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" },
  ).format(d);

export type DatePickerSize = "sm" | "default" | "lg";

const datePickerStyles = cva("sp-datepicker-trigger", {
  variants: {
    size: {
      sm: "sp-datepicker--sm",
      lg: "sp-datepicker--lg",
    },
  },
});

interface PickerShellOptions {
  class?: PropValue<string>;
  /** Props forwarded to the trigger button. */
  rest: Record<string, unknown>;
  /** Extra trigger modifier, e.g. the range variant. */
  triggerClass?: string;
  size?: PropValue<DatePickerSize>;
  /** True while the picker holds no value, so the muted style applies. */
  isPlaceholder: () => boolean;
  /** Text shown inside the trigger. */
  label: () => string;
  /** Builds the popover panel once; `close` closes the popover. */
  panel: (close: () => void) => HTMLElement;
}

/**
 * Shared internals for DatePicker and DatePickerRange: trigger, floating panel,
 * outside-click dismissal and focus restore. Both pickers differ only in the
 * value type and in the panel they render, so their behaviour stays in sync.
 */
function pickerShell(options: PickerShellOptions): Element {
  const { class: cls, rest, triggerClass, size, isPlaceholder, label, panel } = options;
  const open = signal(false);
  const guard = createDismissGuard();
  const close = (): void => open(false);

  const content = panel(close);

  const trigger = h(
    "button",
    {
      type: "button",
      class: mergeClass(datePickerStyles({ size }), mergeClass(triggerClass ?? "", cls)),
      "aria-haspopup": "dialog",
      "aria-expanded": () => (open() ? "true" : "false"),
      onclick: () => {
        if (guard.recent()) return;
        open(!open());
      },
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "ArrowDown" && !open()) {
          e.preventDefault();
          open(true);
        }
      },
      ...rest,
    },
    [
      CALENDAR_SVG(),
      h(
        "span",
        {
          class: () =>
            isPlaceholder() ? "sp-datepicker-placeholder" : "sp-datepicker-value",
        },
        label,
      ),
    ],
  ) as HTMLButtonElement;

  const disposeFloating = createFloating({
    open: () => open(),
    onClose: () => open(false),
    onOutside: () => {
      guard.mark();
      open(false);
    },
    content,
    anchor: trigger,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    guard,
  });

  const root = h("span", { class: "sp-popup-root" }, trigger) as Element;
  ((root as unknown as { _cln?: (() => void)[] })._cln ??= []).push(disposeFloating);
  return root;
}

export interface DatePickerProps {
  value?: PropValue<Date | null>;
  onValueChange?: (date: Date) => void;
  placeholder?: string;
  locale?: string;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 0. */
  weekStartsOn?: WeekStart | (() => WeekStart);
  size?: PropValue<DatePickerSize>;
  /** Show an hour slider (0–23, step 1h) below the calendar; picked dates carry the hour. */
  time?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** DatePicker — Calendar in a popover, with formatted trigger. */
export function DatePicker(props: DatePickerProps = {}): Element {
  const {
    value,
    onValueChange,
    placeholder,
    locale,
    weekStartsOn,
    size,
    time,
    class: cls,
    ...rest
  } = props;

  const state = useStateValue<Date | null>(
    value,
    null,
    onValueChange ? (v) => v !== null && onValueChange(v) : undefined,
  );

  return pickerShell({
    class: cls,
    rest,
    size,
    isPlaceholder: () => state.read() === null,
    label: () =>
      state.read()
        ? formatDate(state.read() as Date, locale, time)
        : (placeholder ?? ""),
    panel: (close) =>
      h(
        "div",
        { class: "sp-datepicker-panel", role: "dialog", tabindex: "-1" },
        Calendar({
          value: () => state.read(),
          onValueChange: (date) => {
            state.write(date);
            // With `time` the hour slider lives in this panel; keep it open so
            // the user can set the hour, then dismiss via outside-click/Escape.
            if (!time) close();
          },
          locale,
          weekStartsOn,
          time,
        }),
      ) as HTMLElement,
  });
}

export interface DateRangePreset {
  label: Child;
  /** A fixed range, or a function evaluated on click (e.g. "today"). */
  range: DateRange | (() => DateRange);
}

export interface DatePickerRangeProps {
  value?: PropValue<DateRange | null>;
  onValueChange?: (range: DateRange) => void;
  placeholder?: string;
  locale?: string;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 0. */
  weekStartsOn?: WeekStart | (() => WeekStart);
  /** Quick range choices rendered beside the calendar. */
  presets?: DateRangePreset[];
  size?: PropValue<DatePickerSize>;
  /** Show hour sliders (0–23, step 1h) below the calendar — one per endpoint. */
  time?: boolean;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * DatePickerRange — start/end picker with optional preset ranges.
 *
 *   const range = signal<DateRange | null>(null);
 *   DatePickerRange({
 *     value: range,
 *     onValueChange: (r) => range(r),
 *     presets: [
 *       { label: "Últimos 7 días", range: () => ({ from: daysAgo(6), to: today() }) },
 *     ],
 *   })
 */
export function DatePickerRange(props: DatePickerRangeProps = {}): Element {
  const {
    value,
    onValueChange,
    placeholder,
    locale,
    weekStartsOn,
    presets,
    size,
    time,
    class: cls,
    ...rest
  } = props;

  const controlled = typeof value === "function";
  const selected = signal<DateRange | null>(
    controlled ? (value as () => DateRange | null)() : (value ?? null),
  );

  if (controlled) {
    // Optimistic mirror: a controlled parent that does not echo the new range
    // back yet must not block the second click (start -> end). Keep the local
    // draft unless the external range actually changes.
    let lastExternal: DateRange | null | undefined;
    effect(() => {
      const next = (value as () => DateRange | null)();
      if (!sameRange(next, lastExternal)) {
        lastExternal = next;
        selected(next);
      }
    });
  }

  const write = (range: DateRange): void => {
    selected(range);
    onValueChange?.(range);
  };

  const label = (): string => {
    const range = selected();
    if (!range || (!range.from && !range.to)) return placeholder ?? "";
    if (range.from && range.to) {
      return `${formatDate(range.from, locale, time)} – ${formatDate(range.to, locale, time)}`;
    }
    return `${formatDate((range.from ?? range.to) as Date, locale, time)} – …`;
  };

  const hasValue = (): boolean => {
    const range = selected();
    return !!range && (!!range.from || !!range.to);
  };

  return pickerShell({
    class: cls,
    rest,
    triggerClass: "sp-datepicker-trigger--range",
    isPlaceholder: () => !hasValue(),
    label,
    panel: (close) => {
      const apply = (range: DateRange): void => {
        write(range);
        // With `time` the hour sliders live in this panel; keep it open until
        // both endpoints have their hour, then dismiss via outside-click/Escape.
        if (range.from && range.to && !time) close();
      };

      const calendar = CalendarRange({
        value: () => selected(),
        onValueChange: apply,
        locale,
        weekStartsOn,
        time,
        defaultMonth: selected()?.from ?? undefined,
      });

      const presetColumn =
        presets && presets.length > 0
          ? h(
              "div",
              {
                class: "sp-range-presets",
                role: "group",
                "aria-label": t("sp.quickRanges"),
              },
              presets.map((preset) =>
                h(
                  "button",
                  {
                    type: "button",
                    class: "sp-range-preset",
                    onclick: () =>
                      apply(
                        typeof preset.range === "function"
                          ? preset.range()
                          : preset.range,
                      ),
                  },
                  preset.label,
                ),
              ),
            )
          : null;

      return h(
        "div",
        {
          class: cn(
            "sp-datepicker-panel",
            "sp-datepicker-panel--range",
            presetColumn && "has-presets",
          ),
          role: "dialog",
          tabindex: "-1",
        },
        [presetColumn, h("div", { class: "sp-datepicker-calendar" }, calendar)],
      ) as HTMLElement;
    },
  });
}
