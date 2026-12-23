import { effect, h, signal, unmount, untrack } from "ignajs";
import type { Child, PropValue } from "ignajs";
import { cn, mergeClass } from "../core/cn.ts";
import { clamp } from "../core/math.ts";
import { readProp } from "../core/props.ts";
import { useStateValue } from "../core/state.ts";
import { onCleanup, uid } from "../primitives/dom.ts";
import { addLang, t } from "../lang/index.ts";
import { Button } from "../components/button.ts";
import { DropdownMenu } from "../components/dropdown-menu.ts";
import { Empty } from "../components/empty.ts";
import { Icon } from "../components/icon.ts";
import { Input } from "../components/input.ts";
import { Popover } from "../components/popover.ts";
import {
  addDashboardWidget,
  moveDashboardWidget,
  removeDashboardWidget,
  resolveDashboardLayout,
  resizeDashboardWidget,
  updateDashboardWidget,
} from "./dashboard-model.ts";
import type {
  DashboardPosition,
  DashboardWidget,
  DashboardWidgetContext,
  DashboardWidgetType,
} from "./dashboard-model.ts";
import { defaultDashboardCatalog } from "./dashboard-widgets.ts";
import { dashboardLang } from "./dashboard-lang.ts";

addLang(dashboardLang);

export type {
  DashboardPosition,
  DashboardSize,
  DashboardWidget,
  DashboardWidgetContext,
  DashboardWidgetType,
} from "./dashboard-model.ts";
export {
  addDashboardWidget,
  compactDashboardWidgets,
  dashboardCollides,
  findDashboardSpot,
  moveDashboardWidget,
  removeDashboardWidget,
  resizeDashboardWidget,
  resolveDashboardLayout,
  updateDashboardWidget,
} from "./dashboard-model.ts";
export {
  appLinkWidget,
  defaultDashboardCatalog,
  kpiWidget,
  noteWidget,
} from "./dashboard-widgets.ts";
export type { AppLinkWidgetOptions } from "./dashboard-widgets.ts";

export interface DashboardProps {
  /** Widget instances. A plain array is uncontrolled (the dashboard owns
   *  them); a getter is controlled (pair it with `onWidgetsChange`).
   *  Defaults to an empty board (or `defaultWidgets`). */
  widgets?: DashboardWidget[] | (() => DashboardWidget[]);
  /** Emitted with the full next layout on every change. Persist it anywhere. */
  onWidgetsChange?: (widgets: DashboardWidget[]) => void;
  /** Widget types available in the add-widget palette. Defaults to the
   *  built-in catalog (app link, KPI, note). */
  catalog?: DashboardWidgetType[] | (() => DashboardWidgetType[]);
  /** Edit mode: drag, resize, add, configure and remove widgets. */
  editable?: PropValue<boolean>;
  /** Emitted when the built-in Edit/Done buttons toggle edit mode. */
  onEditableChange?: (editable: boolean) => void;
  /** Clicking a widget outside edit mode calls this (usually to navigate). */
  onOpen?: (widget: DashboardWidget) => void;
  /** Seed for the reset button. When present, edit mode shows "Reset layout". */
  defaultWidgets?: DashboardWidget[];
  /** Grid columns. Default 12. */
  columns?: number;
  /** Row height in px. Default 72. */
  rowHeight?: number;
  /** Grid gap in px. Default 12. */
  gap?: number;
  title?: Child;
  /** Show the header with the title and Edit/Add/Reset/Done actions. Default true. */
  toolbar?: boolean;
  /** Custom empty state (replaces the default Empty block). */
  empty?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

/**
 * Dashboard — personal widget grid. The app registers widget types in
 * `catalog` and stores instances in `widgets`; the dashboard handles layout,
 * drag & drop, resizing, the add palette and per-widget settings.
 *
 *   Dashboard({
 *     widgets,
 *     onWidgetsChange: (next) => widgets(next),
 *     catalog: [appLinkWidget(), kpiWidget(), noteWidget()],
 *     editable: true,
 *     onOpen: (widget) => navigate(String(widget.config?.href)),
 *   })
 */
export function Dashboard(props: DashboardProps): Element {
  const {
    widgets: widgetsProp,
    onWidgetsChange,
    catalog: catalogProp,
    editable: editableProp,
    onEditableChange,
    onOpen,
    defaultWidgets,
    columns = 12,
    rowHeight = 72,
    gap = 12,
    title,
    toolbar = true,
    empty: emptyProp,
    class: cls,
    ...rest
  } = props;

  const columnCount = Math.max(1, Math.floor(columns));
  const state = useStateValue<DashboardWidget[]>(widgetsProp ?? defaultWidgets, [], onWidgetsChange);
  const editState = useStateValue<boolean>(editableProp, false, onEditableChange);
  const editing = (): boolean => editState.read() === true;

  const layout = signal<Record<string, DashboardPosition>>({});
  const preview = signal<DashboardWidget[] | null>(null);
  const nodes = new Map<string, Element>();
  const nodeStops = new Map<string, (() => void)[]>();
  const stops: (() => void)[] = [];

  const builtIns = defaultDashboardCatalog();
  const catalogList = (): DashboardWidgetType[] => readProp(catalogProp, builtIns);
  const findType = (id: string): DashboardWidgetType | undefined =>
    catalogList().find((item) => item.id === id);

  const addOpen = signal(false);
  const search = signal("");

  const grid = h("div", {
    class: "ig-dashboard-grid",
    style: {
      gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
      gridAutoRows: `${rowHeight}px`,
      gap: `${gap}px`,
    },
  }) as HTMLElement;

  /* ------------------------------------------------------------- layout -- */

  stops.push(
    effect(() => {
      const list = preview() ?? state.read();
      const map: Record<string, DashboardPosition> = {};
      for (const widget of list) map[widget.id] = { x: widget.x, y: widget.y, w: widget.w, h: widget.h };
      layout(map);
    }),
  );

  /* --------------------------------------------------------- add palette -- */

  function addWidget(type: DashboardWidgetType): void {
    const size = type.defaultSize ?? { w: 3, h: 2 };
    const widget: DashboardWidget = {
      id: uid("dw"),
      type: type.id,
      x: 0,
      y: 0,
      w: Math.max(1, Math.min(size.w, columnCount)),
      h: Math.max(1, size.h),
      config: type.defaultConfig?.(),
    };
    state.write(addDashboardWidget(state.read(), widget, columnCount));
    addOpen(false);
    search("");
  }

  const catalogItem = (type: DashboardWidgetType): Element =>
    Button(
      { variant: "ghost", class: "ig-dashboard-catalog-item", onclick: () => addWidget(type) },
      [
        h("span", { class: "ig-dashboard-catalog-icon" }, Icon({ name: type.icon ?? "home" })),
        h("span", { class: "ig-dashboard-catalog-text" }, [
          h("span", { class: "ig-dashboard-catalog-title" }, type.title),
          type.description
            ? h("span", { class: "ig-dashboard-catalog-desc" }, type.description)
            : null,
        ]),
      ],
    );

  const catalogListEl = h("div", { class: "ig-dashboard-catalog" }, () => {
    const query = search().trim().toLowerCase();
    const types = catalogList().filter((type) =>
      !query ? true : `${String(type.id)} ${type.title ?? ""}`.toLowerCase().includes(query),
    );
    return types.length
      ? types.map(catalogItem)
      : [h("p", { class: "ig-dashboard-catalog-empty" }, t("ig.dashboard.emptyCatalog"))];
  }) as HTMLElement;

  const searchInput = Input({
    icon: Icon({ name: "search", size: 16 }),
    placeholder: t("ig.dashboard.search"),
    value: search,
    oninput: (e: Event) => search((e.target as HTMLInputElement).value),
  });

  const addButton = Button({ variant: "outline", size: "sm" }, [
    Icon({ name: "plus", size: 16 }),
    t("ig.dashboard.add"),
  ]);

  const addPopover = toolbar
    ? Popover(
        { trigger: addButton, open: addOpen, onOpenChange: (value) => addOpen(value), align: "end" },
        h("div", { class: "ig-dashboard-add-panel" }, [searchInput, catalogListEl]),
      )
    : null;

  /* -------------------------------------------------------------- toolbar -- */

  const editButton = Button(
    { variant: "outline", size: "sm", onclick: () => editState.write(true) },
    [Icon({ name: "pencil", size: 16 }), t("ig.dashboard.edit")],
  );

  const doneButton = Button(
    { variant: "default", size: "sm", onclick: () => editState.write(false) },
    [Icon({ name: "check", size: 16 }), t("ig.dashboard.done")],
  );

  const resetButton = defaultWidgets
    ? Button(
        {
          variant: "ghost",
          size: "sm",
          onclick: () =>
            state.write(
              defaultWidgets.map((widget) => ({
                ...widget,
                config: widget.config ? { ...widget.config } : widget.config,
              })),
            ),
        },
        [Icon({ name: "rotate-cw", size: 16 }), t("ig.dashboard.reset")],
      )
    : null;

  const viewActions = h(
    "div",
    { class: "ig-dashboard-actions", style: () => ({ display: editing() ? "none" : "" }) },
    [editButton],
  );
  const editActions = h(
    "div",
    { class: "ig-dashboard-actions", style: () => ({ display: editing() ? "" : "none" }) },
    [addPopover, resetButton, doneButton],
  );

  const toolbarEl = toolbar
    ? h("div", { class: "ig-dashboard-toolbar" }, [
        title != null ? h("div", { class: "ig-dashboard-title" }, title) : null,
        h("div", { class: "ig-dashboard-toolbar-spacer" }),
        viewActions,
        editActions,
      ])
    : null;

  /* -------------------------------------------------------------- empty -- */

  const emptyEl = h(
    "div",
    {
      class: "ig-dashboard-empty",
      style: () => ({ display: state.read().length ? "none" : "" }),
    },
    emptyProp ??
      Empty({
        icon: Icon({ name: "home", size: 32 }),
        title: t("ig.dashboard.empty"),
        description: t("ig.dashboard.emptyHint"),
        action: () =>
          editing()
            ? Button(
                {
                  variant: "outline",
                  onclick: () => {
                    if (toolbar) addOpen(true);
                    else editState.write(true);
                  },
                },
                t("ig.dashboard.add"),
              )
            : null,
      }),
  );

  /* -------------------------------------------------------------- widgets -- */

  const currentWidget = (id: string): DashboardWidget | undefined =>
    state.read().find((widget) => widget.id === id);

  function makeApi(id: string): DashboardWidgetContext {
    const read = (): DashboardWidget | undefined => currentWidget(id);
    return {
      get widget() {
        return read()!;
      },
      get editable() {
        return editing();
      },
      get canOpen() {
        return typeof onOpen === "function";
      },
      update: (patch) => state.write(updateDashboardWidget(state.read(), id, patch)),
      updateConfig: (patch) => {
        const widget = read();
        if (!widget) return;
        state.write(
          updateDashboardWidget(state.read(), id, {
            config: { ...(widget.config ?? {}), ...patch },
          }),
        );
      },
      remove: () => state.write(removeDashboardWidget(state.read(), id)),
      open: () => {
        const widget = read();
        if (widget) onOpen?.(widget);
      },
    };
  }

  function createWidgetNode(seed: DashboardWidget): Element {
    const id = seed.id;
    const dragging = signal(false);
    const initialType = findType(seed.type);
    const current = (): DashboardWidget | undefined => currentWidget(id);
    const type = (): DashboardWidgetType | undefined => {
      const widget = current();
      return widget ? findType(widget.type) : undefined;
    };
    const headerTitle = (): Child => {
      const widget = current();
      const widgetType = type();
      return (
        widget?.title ??
        (widget ? widgetType?.getTitle?.(widget) : undefined) ??
        widgetType?.title ??
        widget?.type ??
        ""
      );
    };

    const openSettings = signal(false);

    const settingsButton = initialType?.settings
      ? (() => {
          const api = makeApi(id);
          const panel = h(
            "div",
            { class: "ig-dashboard-settings-panel" },
            initialType.settings?.(seed, api),
          );
          const trigger = Button(
            {
              variant: "ghost",
              size: "icon",
              "aria-label": t("ig.dashboard.configure"),
            },
            Icon({ name: "settings", size: 16 }),
          );
          return Popover(
            {
              trigger,
              open: openSettings,
              onOpenChange: (value) => openSettings(value),
              align: "end",
            },
            panel,
          );
        })()
      : null;

    const duplicate = (): void => {
      const widget = current();
      if (!widget) return;
      state.write(
        addDashboardWidget(
          state.read(),
          { ...widget, id: uid("dw"), config: widget.config ? { ...widget.config } : undefined },
          columnCount,
        ),
      );
    };

    const toggleLock = (): void => {
      const widget = current();
      if (!widget) return;
      state.write(updateDashboardWidget(state.read(), id, { locked: !widget.locked }));
    };

    const actionsMenu = DropdownMenu({
      trigger: Button(
        { variant: "ghost", size: "icon", "aria-label": t("ig.dashboard.actions") },
        Icon({ name: "more-horizontal", size: 16 }),
      ),
      align: "end",
      items: [
        { label: t("ig.dashboard.duplicate"), onSelect: duplicate },
        {
          label: () =>
            current()?.locked ? t("ig.dashboard.unlock")() : t("ig.dashboard.lock")(),
          onSelect: toggleLock,
        },
        { separator: true },
        {
          label: t("ig.dashboard.remove"),
          onSelect: () => state.write(removeDashboardWidget(state.read(), id)),
        },
      ],
    });

    /* ---- dragging ---- */

    const gridMetrics = (): { cellW: number; cellH: number } => {
      const rect = grid.getBoundingClientRect();
      const colW = (rect.width - gap * (columnCount - 1)) / columnCount;
      return { cellW: colW + gap, cellH: rowHeight + gap };
    };

    const narrow = (): boolean =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-width: 640px)").matches;

    /**
     * Pointer session shared by move and resize: tracks deltas on window,
     * previews the computed layout and commits it on release. Escape cancels.
     */
    const beginPointerSession = (
      e: PointerEvent,
      compute: (dx: number, dy: number, cellW: number, cellH: number) => DashboardWidget[],
    ): void => {
      e.preventDefault();
      const { cellW, cellH } = gridMetrics();
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      let cancelled = false;
      const onMove = (event: PointerEvent): void => {
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        if (!moved) {
          moved = true;
          dragging(true);
        }
        preview(compute(dx, dy, cellW, cellH));
      };
      const finish = (): void => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
        window.removeEventListener("keydown", onKey);
        dragging(false);
        const next = preview();
        preview(null);
        if (moved && !cancelled && next) state.write(next);
      };
      const onKey = (event: KeyboardEvent): void => {
        if (event.key !== "Escape") return;
        cancelled = true;
        finish();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      window.addEventListener("keydown", onKey);
    };

    const onHeaderPointerDown = (e: PointerEvent): void => {
      if (!editing() || narrow()) return;
      if ((e.target as HTMLElement).closest(".ig-dashboard-widget-actions")) return;
      const widget = current();
      if (!widget || widget.locked) return;
      const start = layout()[id] ?? widget;
      const base = state.read();
      beginPointerSession(e, (dx, dy, cellW, cellH) => {
        const x = clamp(Math.round(start.x + dx / cellW), 0, Math.max(0, columnCount - start.w));
        const y = Math.max(0, Math.round(start.y + dy / cellH));
        return resolveDashboardLayout(base, id, { x, y, w: start.w, h: start.h }, columnCount);
      });
    };

    const onResizePointerDown = (e: PointerEvent): void => {
      if (!editing() || narrow()) return;
      const widget = current();
      if (!widget || widget.locked) return;
      e.stopPropagation();
      const start = layout()[id] ?? widget;
      const base = state.read();
      const widgetType = findType(widget.type);
      const min = widgetType?.minSize ?? { w: 1, h: 1 };
      const max = widgetType?.maxSize ?? { w: columnCount, h: Number.POSITIVE_INFINITY };
      beginPointerSession(e, (dx, dy, cellW, cellH) => {
        const w = clamp(
          Math.round(start.w + dx / cellW),
          Math.max(1, min.w),
          Math.max(1, Math.min(max.w, columnCount - start.x)),
        );
        const h = clamp(Math.round(start.h + dy / cellH), Math.max(1, min.h), Math.max(1, max.h));
        return resizeDashboardWidget(base, id, w, h, columnCount);
      });
    };

    const onHeaderKeyDown = (e: KeyboardEvent): void => {
      if (!editing() || narrow() || e.target !== e.currentTarget) return;
      const widget = current();
      if (!widget || widget.locked) return;
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      const pos = layout()[id] ?? widget;
      if (!e.shiftKey) {
        const x =
          e.key === "ArrowLeft"
            ? Math.max(0, pos.x - 1)
            : e.key === "ArrowRight"
              ? Math.min(columnCount - pos.w, pos.x + 1)
              : pos.x;
        const y =
          e.key === "ArrowUp" ? Math.max(0, pos.y - 1) : e.key === "ArrowDown" ? pos.y + 1 : pos.y;
        state.write(moveDashboardWidget(state.read(), id, x, y, columnCount));
        return;
      }
      const widgetType = findType(widget.type);
      const min = widgetType?.minSize ?? { w: 1, h: 1 };
      const max = widgetType?.maxSize ?? { w: columnCount, h: Number.POSITIVE_INFINITY };
      const w =
        e.key === "ArrowLeft" || e.key === "ArrowRight"
          ? clamp(
              pos.w + (e.key === "ArrowLeft" ? -1 : 1),
              Math.max(1, min.w),
              Math.max(1, Math.min(max.w, columnCount - pos.x)),
            )
          : pos.w;
      const h =
        e.key === "ArrowUp" || e.key === "ArrowDown"
          ? clamp(pos.h + (e.key === "ArrowUp" ? -1 : 1), Math.max(1, min.h), Math.max(1, max.h))
          : pos.h;
      state.write(resizeDashboardWidget(state.read(), id, w, h, columnCount));
    };

    /* ---- body ---- */

    const bodySlot = h("div", { class: "ig-dashboard-widget-body-slot" }) as HTMLElement;
    let signature = "";
    const stopBody = effect(() => {
      const widget = current();
      if (!widget) return;
      const widgetType = findType(widget.type);
      const sig = JSON.stringify([widget.type, widget.title ?? null, widget.config ?? {}]);
      if (sig === signature) return;
      signature = sig;
      const api = makeApi(id);
      const content =
        widgetType?.render?.(widget, api) ??
        h("div", { class: "ig-dashboard-widget-fallback" }, [
          Icon({ name: "circle-alert", size: 16 }),
          h("span", {}, `${t("ig.dashboard.unknown")()}: ${widget.type}`),
        ]);
      for (const child of Array.from(bodySlot.childNodes)) unmount(child);
      bodySlot.appendChild(h("div", { class: "ig-dashboard-widget-body" }, content) as Node);
    });

    const root = h("div", {
      class: () =>
        cn(
          "ig-dashboard-widget",
          dragging() && "is-dragging",
          !editing() && typeof onOpen === "function" && "is-clickable",
        ),
      "data-widget-id": id,
      "data-widget-type": () => current()?.type ?? seed.type,
      "data-editable": () => String(editing()),
      "data-locked": () => String(current()?.locked === true),
      style: () => {
        const pos = layout()[id] ?? seed;
        return {
          gridColumn: `${pos.x + 1} / span ${pos.w}`,
          gridRow: `${pos.y + 1} / span ${pos.h}`,
        };
      },
      role: () => (!editing() && typeof onOpen === "function" ? "button" : undefined),
      tabindex: () => (!editing() && typeof onOpen === "function" ? "0" : undefined),
      onclick: (e: MouseEvent) => {
        if (editing() || typeof onOpen !== "function") return;
        const target = e.target as HTMLElement | null;
        if (target?.closest("a, button, input, textarea, select")) return;
        const widget = current();
        if (widget) onOpen(widget);
      },
      onkeydown: (e: KeyboardEvent) => {
        if (editing() || typeof onOpen !== "function") return;
        if (e.target !== e.currentTarget) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        const widget = current();
        if (widget) onOpen(widget);
      },
    }) as HTMLElement;

    const header = h("div", {
      class: "ig-dashboard-widget-header",
      "data-drag": () => String(editing() && current()?.locked !== true),
      tabindex: () => (editing() ? "0" : undefined),
      onpointerdown: onHeaderPointerDown,
      onkeydown: onHeaderKeyDown,
    }, [
      initialType?.icon
        ? h("span", { class: "ig-dashboard-widget-icon" }, Icon({ name: initialType.icon, size: 16 }))
        : null,
      h("span", { class: "ig-dashboard-widget-title" }, headerTitle),
      h("span", { class: "ig-dashboard-widget-actions" }, [settingsButton, actionsMenu]),
    ]);

    const resizeHandle = h("div", {
      class: "ig-dashboard-resize-handle",
      "aria-hidden": "true",
      onpointerdown: onResizePointerDown,
    });

    root.append(header, bodySlot, resizeHandle);
    nodeStops.set(id, [stopBody]);
    return root;
  }

  /* ------------------------------------------------------------ reconcile -- */

  stops.push(
    effect(() => {
      const list = state.read();
      const seen = new Set<string>();
      for (const widget of list) {
        seen.add(widget.id);
        // Node effects must not become children of this effect: a re-run would
        // dispose them. untrack() keeps them independent; we dispose them below.
        if (!nodes.has(widget.id)) nodes.set(widget.id, untrack(() => createWidgetNode(widget)));
      }
      for (const [id, node] of nodes) {
        if (seen.has(id)) continue;
        nodeStops.get(id)?.forEach((stop) => stop());
        nodeStops.delete(id);
        unmount(node);
        nodes.delete(id);
      }
      const sorted = [...list].sort((a, b) => a.y - b.y || a.x - b.x);
      for (const widget of sorted) {
        const node = nodes.get(widget.id);
        if (node) grid.appendChild(node);
      }
    }),
  );

  const root = h("div", {
    ...rest,
    class: mergeClass("ig-dashboard", cls),
  }, [toolbarEl, grid, emptyEl]) as HTMLElement;

  onCleanup(root, () => {
    stops.forEach((stop) => stop());
    nodeStops.forEach((list) => list.forEach((stop) => stop()));
    nodeStops.clear();
  });

  return root;
}
