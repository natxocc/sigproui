import type { Child } from "sigpro";
import type { IconName } from "../components/icon.ts";

/** Cell position and size of a widget on the dashboard grid. */
export interface DashboardPosition {
  /** Column index (0-based). */
  x: number;
  /** Row index (0-based). */
  y: number;
  /** Width in columns. */
  w: number;
  /** Height in rows. */
  h: number;
}

/** One widget instance placed on the dashboard. Plain JSON: persist it as-is. */
export interface DashboardWidget extends DashboardPosition {
  id: string;
  /** Catalog type id this instance renders with. */
  type: string;
  /** Overrides the catalog title in the widget header. */
  title?: string;
  /** Per-instance settings consumed by the type's render/settings functions. */
  config?: Record<string, unknown>;
  /** Blocks move/resize while editing. */
  locked?: boolean;
}

export interface DashboardSize {
  w: number;
  h: number;
}

/** Helpers handed to a widget type's render/settings functions. */
export interface DashboardWidgetContext {
  /** Latest widget record (reactive getter: read it when you need it). */
  readonly widget: DashboardWidget;
  /** Whether the dashboard is in edit mode right now. */
  readonly editable: boolean;
  /** Whether the dashboard was given an `onOpen` handler. */
  readonly canOpen: boolean;
  /** Patch the widget record (title, locked, position…). */
  update: (patch: Partial<DashboardWidget>) => void;
  /** Merge entries into the widget config. */
  updateConfig: (patch: Record<string, unknown>) => void;
  /** Remove the widget from the dashboard. */
  remove: () => void;
  /** Run the dashboard's `onOpen` handler for this widget. */
  open: () => void;
}

/**
 * Widget type registered in the dashboard catalog. The app defines the type
 * (title, icon, default size, render) and the dashboard places instances.
 */
export interface DashboardWidgetType {
  id: string;
  /** Label shown in the catalog and in each widget header. */
  title: Child;
  /** Secondary text in the add-widget catalog. */
  description?: Child;
  icon?: IconName;
  defaultSize?: DashboardSize;
  minSize?: DashboardSize;
  maxSize?: DashboardSize;
  /** Seed config for new instances. */
  defaultConfig?: () => Record<string, unknown>;
  /** Header title derived from the instance (e.g. its config label). */
  getTitle?: (widget: DashboardWidget) => Child;
  /** Widget body. Rebuilt when the instance type/config/title changes. */
  render?: (widget: DashboardWidget, api: DashboardWidgetContext) => Child;
  /** Configuration panel shown in edit mode (gear button). */
  settings?: (widget: DashboardWidget, api: DashboardWidgetContext) => Child;
}

/** True when two widgets overlap on the grid. */
export function dashboardCollides(a: DashboardPosition, b: DashboardPosition): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

const byPosition = (a: DashboardPosition, b: DashboardPosition): number => a.y - b.y || a.x - b.x;

const cloneWidget = (widget: DashboardWidget): DashboardWidget => ({
  ...widget,
  config: widget.config ? { ...widget.config } : widget.config,
});

/** First free cell for a `w × h` widget, scanning rows top to bottom. */
export function findDashboardSpot(
  widgets: DashboardWidget[],
  w: number,
  h: number,
  columns = 12,
): { x: number; y: number } {
  const width = Math.max(1, Math.min(w, columns));
  const height = Math.max(1, h);
  const maxY = widgets.reduce((max, item) => Math.max(max, item.y + item.h), 0);
  for (let y = 0; y <= maxY; y++) {
    for (let x = 0; x + width <= columns; x++) {
      const candidate = { x, y, w: width, h: height };
      if (!widgets.some((item) => dashboardCollides(candidate, item))) return { x, y };
    }
  }
  return { x: 0, y: maxY };
}

/** Pull every widget up as far as it fits. `fixedId` keeps its row. */
export function compactDashboardWidgets(
  widgets: DashboardWidget[],
  fixedId?: string,
): DashboardWidget[] {
  const fixed = fixedId ? widgets.find((item) => item.id === fixedId) : undefined;
  const placed: DashboardWidget[] = fixed ? [{ ...fixed }] : [];
  const rest = widgets.filter((item) => item.id !== fixedId).sort(byPosition);
  for (const item of rest) {
    let y = item.y;
    while (y > 0 && !placed.some((p) => dashboardCollides({ ...item, y: y - 1 }, p))) y--;
    placed.push({ ...item, y });
  }
  const map = new Map(placed.map((item) => [item.id, item]));
  return widgets.map((item) => map.get(item.id) ?? item);
}

/** Push overlapping widgets down until each one has its own cells. */
function settleDashboardWidgets(widgets: DashboardWidget[], fixedId?: string): DashboardWidget[] {
  const fixed = fixedId ? widgets.find((item) => item.id === fixedId) : undefined;
  const placed: DashboardWidget[] = fixed ? [{ ...fixed }] : [];
  const rest = widgets.filter((item) => item.id !== fixedId).sort(byPosition);
  for (const item of rest) {
    let y = item.y;
    let guard = 0;
    while (guard++ < 1000 && placed.some((p) => dashboardCollides({ ...item, y }, p))) y++;
    placed.push({ ...item, y });
  }
  const map = new Map(placed.map((item) => [item.id, item]));
  return widgets.map((item) => map.get(item.id) ?? item);
}

/**
 * Place `id` at `position`, push whatever it covers down and compact the rest
 * around it. Returns a new array; the original is untouched.
 */
export function resolveDashboardLayout(
  widgets: DashboardWidget[],
  id: string,
  position: DashboardPosition,
  columns = 12,
): DashboardWidget[] {
  if (!widgets.some((item) => item.id === id)) return widgets;
  const w = Math.max(1, Math.min(position.w, columns));
  const x = Math.max(0, Math.min(position.x, columns - w));
  const target: DashboardPosition = { x, y: Math.max(0, position.y), w, h: Math.max(1, position.h) };
  const next = widgets.map((item) => (item.id === id ? { ...item, ...target } : cloneWidget(item)));
  return compactDashboardWidgets(settleDashboardWidgets(next, id), id);
}

export function moveDashboardWidget(
  widgets: DashboardWidget[],
  id: string,
  x: number,
  y: number,
  columns = 12,
): DashboardWidget[] {
  const widget = widgets.find((item) => item.id === id);
  if (!widget) return widgets;
  return resolveDashboardLayout(widgets, id, { x, y, w: widget.w, h: widget.h }, columns);
}

export function resizeDashboardWidget(
  widgets: DashboardWidget[],
  id: string,
  w: number,
  h: number,
  columns = 12,
): DashboardWidget[] {
  const widget = widgets.find((item) => item.id === id);
  if (!widget) return widgets;
  return resolveDashboardLayout(widgets, id, { x: widget.x, y: widget.y, w, h }, columns);
}

/** Add a widget at the first free spot. Does not mutate the input. */
export function addDashboardWidget(
  widgets: DashboardWidget[],
  widget: DashboardWidget,
  columns = 12,
): DashboardWidget[] {
  const spot = findDashboardSpot(widgets, widget.w, widget.h, columns);
  return [...widgets.map(cloneWidget), { ...cloneWidget(widget), ...spot }];
}

/** Remove a widget and compact the remaining ones. */
export function removeDashboardWidget(widgets: DashboardWidget[], id: string): DashboardWidget[] {
  if (!widgets.some((item) => item.id === id)) return widgets;
  return compactDashboardWidgets(widgets.filter((item) => item.id !== id));
}

/** Patch one widget (shallow merge; config is replaced as a whole). */
export function updateDashboardWidget(
  widgets: DashboardWidget[],
  id: string,
  patch: Partial<DashboardWidget>,
): DashboardWidget[] {
  return widgets.map((item) => (item.id === id ? { ...item, ...patch } : item));
}
