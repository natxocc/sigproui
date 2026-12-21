import { effect, h, signal, untrack } from "@natxocc/sigpro";
import { readProp } from "../core/props.ts";
import { t } from "../lang/index.ts";
import type { Child, PropValue } from "@natxocc/sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { cva } from "../core/variants.ts";
import { addMonths, addYears, sameDay, startOfDay } from "../core/dates.ts";
import { useStateValue } from "../core/state.ts";
import { formatHour, formatWith } from "../lang/format.ts";
import { Slider } from "./slider.ts";
import { Icon } from "./icon.ts";

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

/** 0 = Sunday … 6 = Saturday. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type CalendarSize = "sm" | "default" | "lg";

const calendarStyles = cva("sp-calendar", {
  variants: {
    size: {
      sm: "sp-calendar--sm",
      lg: "sp-calendar--lg",
    },
  },
});

export interface CalendarProps {
  value?: PropValue<Date | null>;
  onValueChange?: (date: Date) => void;
  /** Month shown initially (defaults to today). */
  defaultMonth?: Date;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 0. */
  weekStartsOn?: WeekStart | (() => WeekStart);
  locale?: string;
  min?: Date;
  max?: Date;
  /** Show an hour slider (0–23, step 1h) below the grid; picked dates carry the hour. */
  time?: boolean;
  /** Grid scale: compact, default or roomy. */
  size?: PropValue<CalendarSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface CalendarRangeProps {
  value?: PropValue<DateRange | null>;
  onValueChange?: (range: DateRange) => void;
  /** Month shown initially (defaults to today). */
  defaultMonth?: Date;
  /** First day of the week (0 = Sunday … 6 = Saturday). Default 0. */
  weekStartsOn?: WeekStart | (() => WeekStart);
  locale?: string;
  min?: Date;
  max?: Date;
  /** Show hour sliders (0–23, step 1h) below the grid — one for each endpoint. */
  time?: boolean;
  /** Grid scale: compact, default or roomy. */
  size?: PropValue<CalendarSize>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/** Copy of `d` with the hour set and minutes/seconds/ms zeroed. */
const withHour = (d: Date, hour: number): Date => {
  const copy = new Date(d);
  copy.setHours(hour, 0, 0, 0);
  return copy;
};

/** Value equality used to avoid overwriting an in-progress range. */
export const sameRange = (
  a: DateRange | null | undefined,
  b: DateRange | null | undefined,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.from?.getTime() === b.from?.getTime() && a.to?.getTime() === b.to?.getTime();
};

/**
 * Mirrors a controlled range into the local draft when the external value
 * really changes, ignoring unrelated re-renders and echo-free local drafts.
 */
export function mirrorControlledRange(
  value: () => DateRange | null,
  setSelected: (range: DateRange | null) => void,
): void {
  let lastExternal: DateRange | null | undefined;
  effect(() => {
    const next = value();
    if (!sameRange(next, lastExternal)) {
      lastExternal = next;
      setSelected(next);
    }
  });
}

/** Single or double chevron. */
const CHEVRONS = (dir: "left" | "right", double = false): Element =>
  Icon({
    name: double
      ? dir === "left"
        ? "chevrons-left"
        : "chevrons-right"
      : dir === "left"
        ? "chevron-left"
        : "chevron-right",
    size: 16,
  });

const weekdays = (locale: string | undefined, weekStartsOn: WeekStart): string[] => {
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(2024, 0, 7 + ((i + weekStartsOn) % 7));
    out.push(formatWith(day, { weekday: "short" }, locale));
  }
  return out;
};

interface DayCellState {
  /** Single-selection highlight. */
  selected?: boolean;
  /** Range endpoints. */
  rangeStart?: boolean;
  rangeEnd?: boolean;
  /** Days strictly between the endpoints (or the hover preview). */
  inRange?: boolean;
}

interface MonthGridOptions {
  view: Date;
  weekStartsOn: WeekStart;
  locale?: string;
  min?: Date;
  max?: Date;
  stateFor: (day: Date) => DayCellState;
  onPick: (day: Date) => void;
  onHover?: (day: Date | null) => void;
}

/** Shared 6-week month grid used by Calendar and CalendarRange. */
function monthGrid(options: MonthGridOptions): Element {
  const { view, weekStartsOn, locale, min, max, stateFor, onPick, onHover } = options;
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: Element[] = [];

  for (let i = 0; i < 42; i++) {
    const dayNum = i - offset + 1;
    const date = new Date(view.getFullYear(), view.getMonth(), dayNum);
    const outside = dayNum < 1 || dayNum > daysInMonth;
    const day = startOfDay(date);
    const disabled =
      (min !== undefined && day < startOfDay(min)) ||
      (max !== undefined && day > startOfDay(max));

    // Attributes read the live state in their own reactive bindings, so
    // hovering/selecting only updates classes — the buttons are never replaced
    // between mousedown and click.
    const stateOf = (): DayCellState => stateFor(day);
    const isActive = (state: DayCellState): boolean =>
      !!(state.selected || state.rangeStart || state.rangeEnd);

    cells.push(
      h(
        "button",
        {
          type: "button",
          class: () => {
            const state = stateOf();
            return cn(
              "sp-calendar-day",
              outside && "is-outside",
              state.selected && "is-selected",
              state.rangeStart && "is-range-start",
              state.rangeEnd && "is-range-end",
              state.inRange && "is-in-range",
              sameDay(date, new Date()) && "is-today",
            );
          },
          disabled,
          "aria-selected": () => (isActive(stateOf()) ? "true" : undefined),
          "aria-label": formatWith(date, { dateStyle: "full" }, locale),
          tabindex: () => (isActive(stateOf()) ? "0" : "-1"),
          onmouseenter: () => onHover?.(day),
          onclick: () => onPick(day),
        },
        String(date.getDate()),
      ),
    );
  }

  return h("div", { class: "sp-calendar-grid", onmouseleave: () => onHover?.(null) }, cells);
}

interface CalendarNavOptions {
  getView: () => Date;
  setView: (view: Date) => void;
  locale?: string;
}

const NAV_BTN = "sp-calendar-nav-btn";

/** Month header: « ‹ Month Year › » (outer chevrons step a full year). */
function calendarNav(options: CalendarNavOptions): Element {
  const { getView, setView, locale } = options;
  const monthName = (): string => {
    const month = formatWith(getView(), { month: "long" }, locale);
    return month.charAt(0).toUpperCase() + month.slice(1);
  };
  const yearLabel = (): string => String(getView().getFullYear());

  return h("div", { class: "sp-calendar-nav" }, [
    h("div", { class: "sp-calendar-nav-group" }, [
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("sp.previousYear"),
          onclick: () => setView(addYears(getView(), -1)),
        },
        CHEVRONS("left", true),
      ),
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("sp.previousMonth"),
          onclick: () => setView(addMonths(getView(), -1)),
        },
        CHEVRONS("left"),
      ),
    ]),
    h("div", { class: "sp-calendar-month", "aria-live": "polite" }, [
      h("span", { class: "sp-calendar-month-name" }, monthName),
      h("span", { class: "sp-calendar-year" }, yearLabel),
    ]),
    h("div", { class: "sp-calendar-nav-group" }, [
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("sp.nextMonth"),
          onclick: () => setView(addMonths(getView(), 1)),
        },
        CHEVRONS("right"),
      ),
      h(
        "button",
        {
          type: "button",
          class: NAV_BTN,
          "aria-label": t("sp.nextYear"),
          onclick: () => setView(addYears(getView(), 1)),
        },
        CHEVRONS("right", true),
      ),
    ]),
  ]);
}

interface HourSliderOptions {
  /** Visible row label (reactive getter or string); omit for a bare slider. */
  label?: Child;
  value: () => number;
  onChange: (hour: number) => void;
  locale?: string;
}

/** One hour-of-day row: optional label + range input (0–23, step 1h) + readout. */
function hourSlider(options: HourSliderOptions): Element {
  const { label, value, onChange, locale } = options;
  return h("div", { class: "sp-calendar-time" }, [
    label ? h("span", { class: "sp-calendar-time-label" }, label) : null,
    Slider({
      value,
      onValueChange: onChange,
      min: 0,
      max: 23,
      step: 1,
      "aria-label": typeof label === "function" ? undefined : label,
    }),
    h("span", { class: "sp-calendar-time-value" }, () => formatHour(value(), locale)),
  ]);
}

/** Calendar — month grid with single-date selection. */
export function Calendar(props: CalendarProps = {}): Element {
  const {
    value,
    onValueChange,
    defaultMonth,
    weekStartsOn = 0,
    locale,
    min,
    max,
    time,
    size,
    class: cls,
    ...rest
  } = props;

  const selected = useStateValue<Date | null>(
    value,
    null,
    onValueChange ? (v) => v !== null && onValueChange(v) : undefined,
  );
  const base = defaultMonth ?? new Date();
  const view = signal(new Date(base.getFullYear(), base.getMonth(), 1));

  // Hour of day for the picked date; follows external value changes too.
  // Untracked seed read: construction must not subscribe the caller's scope.
  const hour = signal(untrack(() => selected.read()?.getHours() ?? 0));
  if (time) {
    effect(() => {
      const v = selected.read();
      if (v && v.getHours() !== hour()) hour(v.getHours());
    });
  }

  const weekStart = (): WeekStart =>
    readProp(weekStartsOn);

  const renderGrid = (): Element =>
    monthGrid({
      view: view(),
      weekStartsOn: weekStart(),
      locale,
      min,
      max,
      stateFor: (day) => ({ selected: sameDay(day, selected.read()) }),
      onPick: (day) =>
        selected.write(time ? withHour(startOfDay(day), hour()) : day),
    });

  return h(
    "div",
    { ...rest, class: mergeClass(calendarStyles({ size }), cls) },
    [
      calendarNav({
        getView: view,
        setView: (next) => view(next),
        locale,
      }),
      h(
        "div",
        { class: "sp-calendar-weekdays" },
        () =>
          weekdays(locale, weekStart()).map((d) =>
            h(
              "span",
              { class: "sp-calendar-weekday", "aria-hidden": "true" },
              d,
            ),
          ),
      ),
      h("div", { class: "sp-calendar-body" }, () => renderGrid()),
      time
        ? hourSlider({
            label: t("sp.hour"),
            value: () => hour(),
            onChange: (h) => {
              hour(h);
              const current = selected.read();
              if (current) selected.write(withHour(current, h));
            },
            locale,
          })
        : null,
    ],
  );
}

/**
 * CalendarRange — month grid where a start and an end date can be picked.
 * The first click sets the start, the second one the end; a third click starts
 * a new range. Hovering previews the pending range.
 */
export function CalendarRange(props: CalendarRangeProps = {}): Element {
  const {
    value,
    onValueChange,
    defaultMonth,
    weekStartsOn = 0,
    locale,
    min,
    max,
    time,
    size,
    class: cls,
    ...rest
  } = props;

  const controlled = typeof value === "function";
  // Untrack the seeding read: initializing state must not subscribe the caller's
  // reactive scope, or building this component inside a binding that tracks the
  // value would recreate it (and close any open popup) on every change.
  const selected = signal<DateRange | null>(
    untrack(() => (controlled ? (value as () => DateRange | null)() : (value ?? null))),
  );
  const base = defaultMonth ?? new Date();
  const view = signal(new Date(base.getFullYear(), base.getMonth(), 1));
  const hovered = signal<Date | null>(null);

  // Hour of day per endpoint; follows external value changes too. Seed reads are
  // untracked: construction must not subscribe the caller's reactive scope.
  const fromHour = signal(untrack(() => selected()?.from?.getHours() ?? 0));
  const toHour = signal(untrack(() => selected()?.to?.getHours() ?? 0));
  if (time) {
    effect(() => {
      const from = selected()?.from;
      if (from && from.getHours() !== fromHour()) fromHour(from.getHours());
    });
    effect(() => {
      const to = selected()?.to;
      if (to && to.getHours() !== toHour()) toHour(to.getHours());
    });
  }

  if (controlled) {
    // Optimistic mirror: keep the in-progress selection visible even when the
    // parent has not echoed the new value back through `value` yet. Only reset
    // when the external range really changed (not on unrelated re-renders).
    mirrorControlledRange(
      () => (value as () => DateRange | null)(),
      (next) => selected(next),
    );
  }

  const write = (range: DateRange): void => {
    selected(range);
    onValueChange?.(range);
  };

  const weekStart = (): WeekStart =>
    readProp(weekStartsOn);

  // With `time`, each endpoint carries its slider's hour of day.
  const stamp = (d: Date, h: () => number): Date =>
    time ? withHour(d, h()) : d;

  const pick = (day: Date): void => {
    const current = selected() ?? { from: null, to: null };
    const from = current.from ? startOfDay(current.from) : null;
    const to = current.to ? startOfDay(current.to) : null;
    if (!from || to) {
      write({ from: stamp(day, fromHour), to: null });
    } else if (day < from) {
      write({ from: stamp(day, fromHour), to: stamp(from, toHour) });
    } else {
      write({ from: stamp(from, fromHour), to: stamp(day, toHour) });
    }
  };

  // Moving an endpoint slider rewrites that endpoint's hour (when it exists).
  const setEndpointHour = (which: "from" | "to", h: number): void => {
    if (which === "from") fromHour(h);
    else toHour(h);
    const current = selected();
    if (!current) return;
    const endpoint = current[which];
    if (!endpoint) return;
    write({ ...current, [which]: withHour(endpoint, h) });
  };

  const renderGrid = (): Element =>
    monthGrid({
      view: view(),
      weekStartsOn: weekStart(),
      locale,
      min,
      max,
      stateFor: (day) => {
        const current = selected() ?? { from: null, to: null };
        const from = current.from ? startOfDay(current.from) : null;
        const to = current.to ? startOfDay(current.to) : null;
        const hover = hovered();

        // While only the start is set, hovering previews the range in either
        // direction (the pending end can be before the start).
        let previewFrom = from;
        let previewTo = to;
        if (from && !to && hover) {
          if (hover < from) {
            previewFrom = hover;
            previewTo = from;
          } else {
            previewTo = hover;
          }
        }

        return {
          rangeStart: sameDay(day, from),
          rangeEnd: sameDay(day, to),
          inRange:
            !!previewFrom &&
            !!previewTo &&
            day > previewFrom &&
            day < previewTo,
        };
      },
      onPick: pick,
      onHover: (day) => hovered(day),
    });

  return h(
    "div",
    {
      ...rest,
      class: mergeClass(
        mergeClass(calendarStyles({ size }), "sp-calendar--range"),
        cls,
      ),
    },
    [
      calendarNav({
        getView: view,
        setView: (next) => view(next),
        locale,
      }),
      h(
        "div",
        { class: "sp-calendar-weekdays" },
        () =>
          weekdays(locale, weekStart()).map((d) =>
            h(
              "span",
              { class: "sp-calendar-weekday", "aria-hidden": "true" },
              d,
            ),
          ),
      ),
      h("div", { class: "sp-calendar-body" }, () => renderGrid()),
      ...(time
        ? ([
            hourSlider({
              label: t("sp.from"),
              value: () => fromHour(),
              onChange: (h) => setEndpointHour("from", h),
              locale,
            }),
            hourSlider({
              label: t("sp.to"),
              value: () => toHour(),
              onChange: (h) => setEndpointHour("to", h),
              locale,
            }),
          ] as Element[])
        : []),
    ],
  );
}
