import { h, signal, untrack } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { useStateValue } from "../core/state.ts";
import { createPopup } from "./_popup.ts";
import type { PickerTrigger } from "./_picker.ts";
import { Calendar, CalendarRange, mirrorControlledRange, type DateRange, type WeekStart } from "./calendar.ts";
import { Icon } from "./icon.ts";
import { t } from "../lang/index.ts";
import { formatDate } from "../lang/format.ts";

const CALENDAR_SVG = (): Element => Icon({ name: "calendar", size: 16 });

export type DatePickerSize = "sm" | "default" | "lg";

const datePickerStyles = cva("sp-datepicker-trigger", {
  variants: {
    size: {
      sm: "sp-datepicker--sm",
      lg: "sp-datepicker--lg",
    },
  },
});

interface PickerShellOptions<T> {
  class?: PropValue<string>;
  /** Props forwarded to the default trigger button. */
  rest: Record<string, unknown>;
  /** Extra trigger modifier, e.g. the range variant. */
  triggerClass?: string;
  size?: PropValue<DatePickerSize>;
  /** True while the picker holds no value, so the muted style applies. */
  isPlaceholder: () => boolean;
  /** Text shown inside the default trigger. */
  label: () => string;
  /** Current picker value, exposed to a trigger builder. */
  value: () => T;
  /** Custom trigger element or builder; replaces the default button. */
  trigger?: PickerTrigger<T>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  /** Builds the popover panel once; `close` closes the popover. */
  panel: (close: () => void) => HTMLElement;
}

/**
 * Shared internals for DatePicker and DatePickerRange: trigger, floating panel,
 * outside-click dismissal and focus restore. Both pickers differ only in the
 * value type and in the panel they render, so their behaviour stays in sync.
 */
function pickerShell<T>(options: PickerShellOptions<T>): Element {
  const {
    class: cls,
    rest,
    triggerClass,
    size,
    isPlaceholder,
    label,
    value,
    trigger,
    open,
    onOpenChange,
    panel,
  } = options;
  const popup = createPopup({
    trigger: (api) => {
      if (typeof trigger === "function") {
        return trigger({ open: api.open, label, isPlaceholder, value });
      }
      if (trigger) return trigger;
      return h(
        "button",
        {
          type: "button",
          class: mergeClass(datePickerStyles({ size }), mergeClass(triggerClass ?? "", cls)),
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
    },
    content: (api) => panel(() => api.setOpen(false)),
    open,
    onOpenChange,
    side: "bottom",
    align: "start",
    sideOffset: 6,
    toggleOnClick: true,
    ariaHaspopup: "dialog",
  });
  return popup.root;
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
  /** Custom trigger element, or builder receiving the open state and formatted label/value. */
  trigger?: PickerTrigger<Date | null>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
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
    trigger,
    open,
    onOpenChange,
    ...rest
  } = props;

  const state = useStateValue<Date | null>(
    value,
    null,
    onValueChange ? (v) => v !== null && onValueChange(v) : undefined,
  );

  return pickerShell<Date | null>({
    class: cls,
    rest,
    size,
    trigger,
    open,
    onOpenChange,
    isPlaceholder: () => state.read() === null,
    value: () => state.read(),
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
          size,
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
  /** Custom trigger element, or builder receiving the open state and formatted label/value. */
  trigger?: PickerTrigger<DateRange | null>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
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
    trigger,
    open,
    onOpenChange,
    ...rest
  } = props;

  const controlled = typeof value === "function";
  // Untrack the seeding read: initializing state must not subscribe the caller's
  // reactive scope, or building this component inside a binding that tracks the
  // value would recreate it (and close any open popup) on every change.
  const selected = signal<DateRange | null>(
    untrack(() => (controlled ? (value as () => DateRange | null)() : (value ?? null))),
  );

  if (controlled) {
    // Optimistic mirror: a controlled parent that does not echo the new range
    // back yet must not block the second click (start -> end). Keep the local
    // draft unless the external range actually changes.
    mirrorControlledRange(
      () => (value as () => DateRange | null)(),
      (next) => selected(next),
    );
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

  return pickerShell<DateRange | null>({
    class: cls,
    rest,
    triggerClass: "sp-datepicker-trigger--range",
    trigger,
    open,
    onOpenChange,
    isPlaceholder: () => !hasValue(),
    value: () => selected(),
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
        size,
        // Untracked seed read: construction must not subscribe the caller's scope.
        defaultMonth: untrack(() => selected()?.from) ?? undefined,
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
