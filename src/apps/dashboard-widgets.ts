import { h, signal } from "ignajs";
import type { Child, Signal } from "ignajs";
import { addLang, t } from "../lang/index.ts";
import { Icon } from "../components/icon.ts";
import { Indicator } from "../components/indicator.ts";
import { Field } from "../components/field.ts";
import { Input, Textarea } from "../components/input.ts";
import { Markdown } from "../components/markdown.ts";
import type { DashboardWidget, DashboardWidgetContext, DashboardWidgetType } from "./dashboard-model.ts";
import { dashboardLang } from "./dashboard-lang.ts";

addLang(dashboardLang);


const configString = (widget: DashboardWidget, key: string): string => {
  const value = widget.config?.[key];
  return value === undefined || value === null ? "" : String(value);
};

/** Bind a settings input to a local signal and forward every change. */
const bind =
  (sig: Signal<string>, api: DashboardWidgetContext, key: string) =>
  (e: Event): void => {
    sig((e.target as HTMLInputElement | HTMLTextAreaElement).value);
    api.updateConfig({ [key]: sig() });
  };

const settingsHint = (): Child =>
  h("p", { class: "ig-dashboard-settings-hint" }, t("ig.dashboard.settingsHint"));

/* ----------------------------------------------------------------- app link -- */

export interface AppLinkWidgetOptions {
  /** Availability probe for each instance; shows a status dot. */
  check?: (widget: DashboardWidget) => boolean | Promise<boolean>;
}

/**
 * App link widget type: a tile that opens another app/page. Register it in
 * the dashboard catalog:
 *
 *   appLinkWidget({ check: (w) => ping(String(w.config?.href)) })
 */
export function appLinkWidget(options: AppLinkWidgetOptions = {}): DashboardWidgetType {
  const { check } = options;
  return {
    id: "app-link",
    title: t("ig.dashboard.appLink"),
    description: t("ig.dashboard.appLinkDesc"),
    icon: "external-link",
    defaultSize: { w: 3, h: 1 },
    minSize: { w: 2, h: 1 },
    maxSize: { w: 6, h: 2 },
    defaultConfig: () => ({ label: "App", href: "#", icon: "external-link" }),
    getTitle: (widget) =>
      configString(widget, "label") ? configString(widget, "label") : t("ig.dashboard.appLink"),
    render: (widget, api) => {
      const status = signal<"unknown" | "up" | "down">("unknown");
      if (check) {
        Promise.resolve()
          .then(() => check(widget))
          .then((ok) => status(ok ? "up" : "down"))
          .catch(() => status("down"));
      }
      const statusLabel = (): string =>
        status() === "up"
          ? t("ig.dashboard.statusUp")()
          : status() === "down"
            ? t("ig.dashboard.statusDown")()
            : "";
      return h(
        "a",
        {
          class: "ig-dashboard-app-link",
          href: configString(widget, "href") || "#",
          onclick: (e: MouseEvent) => {
            if (api.editable) {
              e.preventDefault();
              return;
            }
            if (api.canOpen) {
              e.preventDefault();
              api.open();
            }
          },
        },
        [
          h("span", { class: "ig-dashboard-app-icon" }, Icon({ name: configString(widget, "icon") || "external-link" })),
          h("span", { class: "ig-dashboard-app-text" }, [
            h("span", { class: "ig-dashboard-app-label" }, configString(widget, "label")),
            configString(widget, "description")
              ? h("span", { class: "ig-dashboard-app-desc" }, configString(widget, "description"))
              : null,
          ]),
          check
            ? Indicator({
                variant: () =>
                  status() === "unknown" ? "neutral" : status() === "up" ? "success" : "error",
                size: "sm",
                "aria-label": statusLabel,
                title: statusLabel,
              })
            : null,
        ],
      );
    },
    settings: (widget, api) => {
      const config = widget.config ?? {};
      const label = signal(String(config.label ?? ""));
      const href = signal(String(config.href ?? ""));
      const description = signal(String(config.description ?? ""));
      const icon = signal(String(config.icon ?? "external-link"));
      return h("div", { class: "ig-dashboard-settings" }, [
        Field({ label: t("ig.dashboard.label") }, Input({ value: label, oninput: bind(label, api, "label") })),
        Field({ label: t("ig.dashboard.href") }, Input({ value: href, oninput: bind(href, api, "href") })),
        Field({ label: t("ig.dashboard.description") }, Input({ value: description, oninput: bind(description, api, "description") })),
        Field({ label: t("ig.dashboard.icon") }, Input({ value: icon, oninput: bind(icon, api, "icon") })),
        settingsHint(),
      ]);
    },
  };
}

/* ---------------------------------------------------------------------- kpi -- */

const sparkline = (values: number[]): Element => {
  const width = 100;
  const height = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - 2 - ((value - min) / span) * (height - 4);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  return h(
    "svg",
    {
      class: "ig-dashboard-spark",
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: "none",
      "aria-hidden": "true",
    },
    [
      h("path", {
        d: `M${points.join(" L")}`,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "vector-effect": "non-scaling-stroke",
      }),
    ],
  );
};

const trendValues = (widget: DashboardWidget): number[] =>
  Array.isArray(widget.config?.trend)
    ? (widget.config.trend as unknown[]).map(Number).filter((n) => Number.isFinite(n))
    : [];

/** KPI widget type: headline number, delta and optional sparkline. */
export function kpiWidget(): DashboardWidgetType {
  return {
    id: "kpi",
    title: t("ig.dashboard.kpi"),
    description: t("ig.dashboard.kpiDesc"),
    icon: "arrow-up",
    defaultSize: { w: 3, h: 2 },
    minSize: { w: 2, h: 1 },
    defaultConfig: () => ({ label: "Metric", value: "0" }),
    getTitle: (widget) =>
      configString(widget, "label") ? configString(widget, "label") : t("ig.dashboard.kpi"),
    render: (widget) => {
      const trend = trendValues(widget);
      const rawDelta = widget.config?.delta;
      const delta = Number(rawDelta);
      const hasDelta = rawDelta !== undefined && rawDelta !== "" && Number.isFinite(delta);
      return h("div", { class: "ig-dashboard-kpi" }, [
        h("div", { class: "ig-dashboard-kpi-label" }, configString(widget, "label")),
        h("div", { class: "ig-dashboard-kpi-value" }, configString(widget, "value") || "0"),
        hasDelta
          ? h(
              "div",
              { class: "ig-dashboard-kpi-delta", "data-trend": delta >= 0 ? "up" : "down" },
              [
                Icon({ name: delta >= 0 ? "arrow-up" : "arrow-down", size: 14 }),
                `${delta > 0 ? "+" : ""}${delta}${configString(widget, "suffix")}`,
              ],
            )
          : null,
        trend.length > 1 ? sparkline(trend) : null,
      ]);
    },
    settings: (widget, api) => {
      const config = widget.config ?? {};
      const label = signal(String(config.label ?? ""));
      const value = signal(String(config.value ?? ""));
      const delta = signal(String(config.delta ?? ""));
      const suffix = signal(String(config.suffix ?? ""));
      const trend = signal(trendValues(widget).join(", "));
      const commitTrend = (e: Event): void => {
        trend((e.target as HTMLInputElement).value);
        const parsed = trend()
          .split(",")
          .map((part) => Number(part.trim()))
          .filter((n) => Number.isFinite(n));
        api.updateConfig({ trend: parsed });
      };
      return h("div", { class: "ig-dashboard-settings" }, [
        Field({ label: t("ig.dashboard.label") }, Input({ value: label, oninput: bind(label, api, "label") })),
        Field({ label: t("ig.dashboard.value") }, Input({ value, oninput: bind(value, api, "value") })),
        Field({ label: t("ig.dashboard.delta") }, Input({ value: delta, oninput: bind(delta, api, "delta") })),
        Field({ label: t("ig.dashboard.suffix") }, Input({ value: suffix, oninput: bind(suffix, api, "suffix") })),
        Field({ label: t("ig.dashboard.trend") }, Input({ value: trend, oninput: commitTrend })),
        settingsHint(),
      ]);
    },
  };
}

/* --------------------------------------------------------------------- note -- */

/** Note widget type: a short markdown note. */
export function noteWidget(): DashboardWidgetType {
  return {
    id: "note",
    title: t("ig.dashboard.note"),
    description: t("ig.dashboard.noteDesc"),
    icon: "file-text",
    defaultSize: { w: 4, h: 2 },
    minSize: { w: 2, h: 1 },
    defaultConfig: () => ({ text: "" }),
    getTitle: () => t("ig.dashboard.note"),
    render: (widget) =>
      configString(widget, "text")
        ? Markdown({ content: configString(widget, "text") })
        : h("p", { class: "ig-dashboard-note-empty" }, t("ig.dashboard.noteEmpty")),
    settings: (widget, api) => {
      const text = signal(String(widget.config?.text ?? ""));
      return h("div", { class: "ig-dashboard-settings" }, [
        Field(
          { label: t("ig.dashboard.text") },
          Textarea({ rows: 5, value: text, oninput: bind(text, api, "text") }),
        ),
        settingsHint(),
      ]);
    },
  };
}

/** Built-in catalog used when the dashboard receives no `catalog` prop. */
export function defaultDashboardCatalog(): DashboardWidgetType[] {
  return [appLinkWidget(), kpiWidget(), noteWidget()];
}
