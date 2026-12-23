import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { cn, mergeClass } from "../core/cn.ts";
import { addDays, startOfWeek } from "../core/dates.ts";
import { useStateValue } from "../core/state.ts";
import { onCleanup } from "../primitives/dom.ts";
import { t } from "../lang/index.ts";
import { formatWith } from "../lang/format.ts";
import { Button } from "../components/button.ts";
import { Icon } from "../components/icon.ts";
import { Select } from "../components/select.ts";
import {
  cardsOf,
  kanbanChecklistStats,
  kanbanPriorityRank,
  kanbanUserAvatar,
  kanbanUserKey,
  kanbanUserName,
  parseKanbanDate,
  updateKanbanCard,
  type KanbanCard,
  type KanbanColumn,
  type KanbanPermissions,
  type KanbanPriority,
} from "./kanban-model.ts";
import type { ListTagInput } from "../components/list.ts";

export type GanttScale = "day" | "week" | "month" | "quarter";
export type GanttGroupBy = "column" | "assignee" | "priority" | "label";

export interface GanttProps {
  /** Board columns/tasks. Plain array = local state; getter = controlled. */
  columns?: PropValue<KanbanColumn[]>;
  /** Called with the next columns after a bar move/resize (controlled mode). */
  onColumnsChange?: (next: KanbanColumn[]) => void;
  /** Called after a bar drag updates a card's dates. */
  onCardUpdate?: (cardId: string, patch: Partial<KanbanCard>) => void;
  /** Called when a task row or bar is activated. */
  onCardClick?: (
    card: KanbanCard,
    column: KanbanColumn,
    event: MouseEvent | KeyboardEvent,
  ) => void;
  /** Allow moving/resizing bars (still gated by `permissions`). */
  editable?: boolean;
  /** Capability permissions; bar editing uses `editCard`. */
  permissions?: KanbanPermissions;
  /** Timeline scale (getter = controlled, plain = seed). */
  scale?: PropValue<GanttScale>;
  onScaleChange?: (scale: GanttScale) => void;
  /** Row grouping mode (getter = controlled, plain = seed). */
  groupBy?: PropValue<GanttGroupBy>;
  onGroupByChange?: (groupBy: GanttGroupBy) => void;
  title?: Child;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const DAY_MS = 86_400_000;
const ROW_H = 34;
const GROUP_H = 30;

const serialOf = (d: Date): number =>
  Math.floor(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS,
  );

const dateFromSerial = (serial: number): Date => {
  const d = new Date(serial * DAY_MS);
  return new Date(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    12,
    0,
    0,
    0,
  );
};

const startOfDay = (d: Date): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const childText = (value: Child | undefined): string => {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map((v) => childText(v as Child)).join(" ");
  if (typeof value === "function") {
    try {
      return childText(value() as Child);
    } catch {
      return "";
    }
  }
  if (typeof Node !== "undefined" && value instanceof Node) {
    return (value.textContent ?? "").trim();
  }
  return "";
};

const tagLabel = (tag: ListTagInput): string =>
  typeof tag === "string" ? tag : childText(tag.label);

const cardTitle = (card: KanbanCard): string =>
  childText(card.title) || card.id;

const cardRange = (card: KanbanCard): { start: Date; end: Date } | null => {
  const s = parseKanbanDate(card.startDate);
  const e = parseKanbanDate(card.dueDate);
  if (!s && !e) return null;
  const start = startOfDay(s ?? e!);
  const end = startOfDay(e ?? s!);
  return end.getTime() < start.getTime() ? { start: end, end: start } : { start, end };
};

const priorityText = (priority: KanbanPriority | undefined): string => {
  if (priority === "low") return t("sp.priorityLow")();
  if (priority === "medium") return t("sp.priorityMedium")();
  if (priority === "high") return t("sp.priorityHigh")();
  if (priority === "urgent") return t("sp.priorityUrgent")();
  return t("sp.noPriority")();
};

const PX_PER_DAY: Record<GanttScale, number> = {
  day: 40,
  week: 14,
  month: 6,
  quarter: 2.5,
};

const EVAL_PERM = (
  rule: boolean | ((card: KanbanCard, col: KanbanColumn) => boolean) | undefined,
  card: KanbanCard,
  col: KanbanColumn,
): boolean => (typeof rule === "function" ? rule(card, col) : rule ?? true);

interface TaskRef {
  card: KanbanCard;
  column: KanbanColumn;
}

interface GanttGroup {
  key: string;
  label: string;
  tasks: TaskRef[];
}

type GanttRow =
  | { kind: "group"; key: string; label: string; count: number }
  | { kind: "task"; ref: TaskRef };

const buildGroups = (
  columns: KanbanColumn[],
  groupBy: GanttGroupBy,
): GanttGroup[] => {
  const tasks: TaskRef[] = [];
  for (const column of columns) {
    if (column.archived) continue;
    for (const card of cardsOf(column)) {
      if (!card.archived) tasks.push({ card, column });
    }
  }
  if (groupBy === "column") {
    return columns
      .filter((col) => !col.archived)
      .map((col) => ({
        key: `column:${col.id}`,
        label: childText(col.title) || col.id,
        tasks: tasks.filter((ref) => ref.column.id === col.id),
      }))
      .filter((group) => group.tasks.length > 0);
  }
  const groups = new Map<string, { label: string; tasks: TaskRef[] }>();
  const push = (key: string, label: string, ref: TaskRef): void => {
    const existing = groups.get(key);
    if (existing) existing.tasks.push(ref);
    else groups.set(key, { label, tasks: [ref] });
  };
  if (groupBy === "assignee") {
    for (const ref of tasks) {
      const user = ref.card.assignees?.[0];
      if (user) {
        const key = kanbanUserKey(user) || "__unassigned__";
        push(key, kanbanUserName(user) || key, ref);
      } else {
        push("__unassigned__", t("sp.unassigned")(), ref);
      }
    }
    return Array.from(groups.entries())
      .map(([key, value]) => ({ key, label: value.label, tasks: value.tasks }))
      .sort((a, b) => {
        if (a.key === "__unassigned__") return 1;
        if (b.key === "__unassigned__") return -1;
        return a.label.localeCompare(b.label);
      });
  }
  if (groupBy === "priority") {
    const order: Array<KanbanPriority | null> = [
      "urgent",
      "high",
      "medium",
      "low",
      null,
    ];
    for (const ref of tasks) {
      const priority = ref.card.priority ?? null;
      const key = priority ?? "__none__";
      push(key, priorityText(priority ?? undefined), ref);
    }
    return order
      .filter((priority) => groups.has(priority ?? "__none__"))
      .map((priority) => {
        const key = priority ?? "__none__";
        const value = groups.get(key)!;
        return { key, label: value.label, tasks: value.tasks };
      });
  }
  for (const ref of tasks) {
    const label = ref.card.tags?.map(tagLabel).find(Boolean);
    if (label) push(label, label, ref);
    else push("__unlabeled__", t("sp.unlabeled")(), ref);
  }
  return Array.from(groups.entries())
    .map(([key, value]) => ({ key, label: value.label, tasks: value.tasks }))
    .sort((a, b) => {
      if (a.key === "__unlabeled__") return 1;
      if (b.key === "__unlabeled__") return -1;
      return a.label.localeCompare(b.label);
    });
};

interface TimelineRange {
  start: Date;
  endExclusive: Date;
  startSerial: number;
  endSerial: number;
}

const computeRange = (
  groups: GanttGroup[],
  scale: GanttScale,
): TimelineRange => {
  const today = startOfDay(new Date());
  let min: Date | null = null;
  let max: Date | null = null;
  for (const group of groups) {
    for (const { card } of group.tasks) {
      const range = cardRange(card);
      if (!range) continue;
      if (!min || range.start.getTime() < min.getTime()) min = range.start;
      if (!max || range.end.getTime() > max.getTime()) max = range.end;
    }
  }
  if (!min || !max) {
    min = today;
    max = today;
  }
  const pad =
    scale === "day" ? 3 : scale === "week" ? 7 : scale === "month" ? 15 : 30;
  let start = addDays(min, -pad);
  let end = addDays(max, pad);
  if (scale === "week") {
    start = startOfWeek(start, 1);
    end = addDays(startOfWeek(end, 1), 6);
  } else if (scale === "month") {
    start = new Date(start.getFullYear(), start.getMonth(), 1);
    end = new Date(end.getFullYear(), end.getMonth() + 1, 0);
  } else if (scale === "quarter") {
    start = new Date(start.getFullYear(), Math.floor(start.getMonth() / 3) * 3, 1);
    end = new Date(end.getFullYear(), Math.floor(end.getMonth() / 3) * 3 + 3, 0);
  }
  const endExclusive = addDays(end, 1);
  return {
    start,
    endExclusive,
    startSerial: serialOf(start),
    endSerial: serialOf(endExclusive),
  };
};

interface HeaderCell {
  left: number;
  width: number;
  label: string;
  start: Date;
}

const buildHeaderCells = (
  range: TimelineRange,
  scale: GanttScale,
  pxPerDay: number,
): HeaderCell[] => {
  const cells: HeaderCell[] = [];
  let cursor = range.start;
  let left = 0;
  while (serialOf(cursor) < range.endSerial) {
    let next: Date;
    if (scale === "day") next = addDays(cursor, 1);
    else if (scale === "week") next = addDays(cursor, 7);
    else if (scale === "month") next = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    else next = new Date(cursor.getFullYear(), Math.floor(cursor.getMonth() / 3) * 3 + 3, 1);
    const days = Math.max(1, serialOf(next) - serialOf(cursor));
    const width = days * pxPerDay;
    let label: string;
    if (scale === "day") {
      label = formatWith(cursor, { weekday: "short", day: "numeric" });
    } else if (scale === "week") {
      label = formatWith(cursor, { month: "short", day: "numeric" });
    } else if (scale === "month") {
      label = formatWith(cursor, { month: "short", year: "numeric" });
    } else {
      label = `Q${Math.floor(cursor.getMonth() / 3) + 1} ${cursor.getFullYear()}`;
    }
    cells.push({ left, width, label, start: cursor });
    left += width;
    cursor = next;
  }
  return cells;
};

/**
 * Gantt — timeline view for task boards. Uses `KanbanColumn[]`/`KanbanCard[]`
 * directly: bars span `startDate` → `dueDate`, grouped by column, assignee,
 * priority or label. Bars can be moved/resized (gated by `permissions.editCard`)
 * and `dependsOn` relationships are drawn as arrows. Controlled with a getter
 * `columns` + `onColumnsChange`, or uncontrolled with a plain array.
 */
export function Gantt(props: GanttProps = {}): Element {
  const {
    columns,
    onColumnsChange,
    onCardUpdate,
    onCardClick,
    editable = true,
    permissions,
    title,
    class: cls,
    ...rest
  } = props;
  const state = useStateValue(
    columns as PropValue<KanbanColumn[]> | undefined,
    [] as KanbanColumn[],
    onColumnsChange,
  );
  const getColumns = state.read;
  const scaleState = useStateValue<GanttScale>(props.scale, "week", props.onScaleChange);
  const groupState = useStateValue<GanttGroupBy>(
    props.groupBy,
    "column",
    props.onGroupByChange,
  );
  const collapsed = signal<Set<string>>(new Set());

  let lastDragAt = 0;
  let dragCleanup: (() => void) | null = null;
  let scrollEl: HTMLElement | null = null;
  let viewInfo = { startSerial: 0, pxPerDay: PX_PER_DAY.week };

  const canEditCard = (card: KanbanCard, col: KanbanColumn): boolean =>
    editable && EVAL_PERM(permissions?.editCard, card, col);

  const applyPatch = (cardId: string, patch: Partial<KanbanCard>): void => {
    const current = getColumns();
    let targetCol: KanbanColumn | undefined;
    let targetCard: KanbanCard | undefined;
    for (const col of current) {
      const found = cardsOf(col).find((card) => card.id === cardId);
      if (found) {
        targetCol = col;
        targetCard = found;
        break;
      }
    }
    if (!targetCol || !targetCard || !canEditCard(targetCard, targetCol)) return;
    const next = updateKanbanCard(current, cardId, patch);
    state.write(next);
    onCardUpdate?.(cardId, patch);
  };

  const openCard = (
    ref: TaskRef,
    event: MouseEvent | KeyboardEvent,
  ): void => {
    onCardClick?.(ref.card, ref.column, event);
  };

  const toggleGroup = (key: string): void => {
    const next = new Set(collapsed());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    collapsed(next);
  };

  const startDrag = (
    event: PointerEvent,
    ref: TaskRef,
    barEl: HTMLElement,
    mode: "move" | "start" | "end",
    original: { start: Date; end: Date },
    pxPerDay: number,
    rangeStartSerial: number,
  ): void => {
    if (!canEditCard(ref.card, ref.column) || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    dragCleanup?.();
    const cardId = ref.card.id;
    const startX = event.clientX;
    const origStart = serialOf(original.start);
    const origEnd = serialOf(original.end);
    let delta = 0;

    const preview = (): { start: number; end: number } => {
      if (mode === "move") return { start: origStart + delta, end: origEnd + delta };
      if (mode === "start") {
        return { start: Math.min(origStart + delta, origEnd), end: origEnd };
      }
      return { start: origStart, end: Math.max(origEnd + delta, origStart) };
    };

    const onMove = (moveEvent: PointerEvent): void => {
      delta = Math.round((moveEvent.clientX - startX) / pxPerDay);
      const p = preview();
      barEl.style.left = `${(p.start - rangeStartSerial) * pxPerDay}px`;
      barEl.style.width = `${Math.max(6, (p.end - p.start + 1) * pxPerDay)}px`;
    };

    const cleanup = (): void => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      dragCleanup = null;
    };

    const onUp = (): void => {
      cleanup();
      const p = preview();
      if (p.start !== origStart || p.end !== origEnd) {
        lastDragAt = Date.now();
        applyPatch(cardId, {
          startDate: dateFromSerial(p.start),
          dueDate: dateFromSerial(p.end),
        });
      }
    };

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    dragCleanup = cleanup;
  };

  const renderTimeline = (): Element => {
    const cols = getColumns();
    const scale = scaleState.read();
    const groupBy = groupState.read();
    const collapsedSet = collapsed();
    const groups = buildGroups(cols, groupBy);
    const allTasks = groups.flatMap((group) => group.tasks);
    if (allTasks.length === 0) {
      scrollEl = null;
      return h("div", { class: "sp-gantt-empty" }, t("sp.noCards"));
    }
    const pxPerDay = PX_PER_DAY[scale];
    const range = computeRange(groups, scale);
    const totalWidth = (range.endSerial - range.startSerial) * pxPerDay;
    viewInfo = { startSerial: range.startSerial, pxPerDay };
    const cells = buildHeaderCells(range, scale, pxPerDay);

    const rowLayout: Array<{ row: GanttRow; top: number; height: number }> = [];
    const taskPos = new Map<
      string,
      { top: number; height: number; startSerial: number; endSerial: number }
    >();
    let y = 0;
    for (const group of groups) {
      rowLayout.push({
        row: {
          kind: "group",
          key: group.key,
          label: group.label,
          count: group.tasks.length,
        },
        top: y,
        height: GROUP_H,
      });
      y += GROUP_H;
      if (collapsedSet.has(group.key)) continue;
      for (const ref of group.tasks) {
        const dateRange = cardRange(ref.card);
        rowLayout.push({
          row: { kind: "task", ref },
          top: y,
          height: ROW_H,
        });
        if (dateRange) {
          taskPos.set(ref.card.id, {
            top: y,
            height: ROW_H,
            startSerial: serialOf(dateRange.start),
            endSerial: serialOf(dateRange.end),
          });
        }
        y += ROW_H;
      }
    }
    const bodyHeight = Math.max(y, ROW_H);

    const makeBar = (
      ref: TaskRef,
      dateRange: { start: Date; end: Date },
      rangeStartSerial: number,
      px: number,
    ): Element => {
      const card = ref.card;
      const startSerial = serialOf(dateRange.start);
      const endSerial = serialOf(dateRange.end);
      const left = (startSerial - rangeStartSerial) * px;
      const width = Math.max(6, (endSerial - startSerial + 1) * px);
      const editableCard = canEditCard(card, ref.column);
      const stats = kanbanChecklistStats(card.checklist);
      const pct = stats ? Math.round((stats.done / stats.total) * 100) : 0;
      let barEl!: HTMLElement;
      const bar = h(
        "button",
        {
          type: "button",
          class: () => cn("sp-gantt-bar", card.disabled && "is-disabled"),
          "data-priority": card.priority ?? undefined,
          "data-card-id": card.id,
          style: `left:${left}px;width:${width}px;`,
          onclick: (event: MouseEvent) => {
            if (Date.now() - lastDragAt < 250) return;
            openCard(ref, event);
          },
          onpointerdown: (event: PointerEvent) => {
            startDrag(event, ref, barEl, "move", dateRange, px, rangeStartSerial);
          },
        },
        [
          pct > 0
            ? h("span", {
                class: "sp-gantt-bar-progress",
                style: `width:${Math.min(100, pct)}%;`,
              })
            : null,
          h("span", { class: "sp-gantt-bar-label" }, cardTitle(card)),
          editableCard
            ? h("span", {
                class: "sp-gantt-handle sp-gantt-handle-start",
                onpointerdown: (event: PointerEvent) => {
                  event.stopPropagation();
                  startDrag(event, ref, barEl, "start", dateRange, px, rangeStartSerial);
                },
              })
            : null,
          editableCard
            ? h("span", {
                class: "sp-gantt-handle sp-gantt-handle-end",
                onpointerdown: (event: PointerEvent) => {
                  event.stopPropagation();
                  startDrag(event, ref, barEl, "end", dateRange, px, rangeStartSerial);
                },
              })
            : null,
        ],
      ) as HTMLElement;
      barEl = bar;
      return bar;
    };

    const rowNodes = rowLayout.map(({ row, height }) => {
      if (row.kind === "group") {
        const isCollapsed = (): boolean => collapsed().has(row.key);
        return h(
          "div",
          {
            class: "sp-gantt-row sp-gantt-group-row",
            style: `height:${height}px;`,
          },
          [
            h("div", { class: "sp-gantt-row-label sp-gantt-group-label" }, [
              h(
                "button",
                {
                  type: "button",
                  class: "sp-gantt-group-toggle",
                  "aria-expanded": () => (isCollapsed() ? "false" : "true"),
                  onclick: () => toggleGroup(row.key),
                },
                [
                  Icon({
                    name: "chevron-right",
                    size: "sm",
                    class: () => cn("sp-gantt-chevron", !isCollapsed() && "is-open"),
                  }),
                  h("span", { class: "sp-gantt-group-name" }, row.label),
                  h("span", { class: "sp-gantt-group-count" }, String(row.count)),
                ],
              ),
            ]),
            h("div", {
              class: "sp-gantt-row-track",
              style: `width:${totalWidth}px;`,
            }),
          ],
        );
      }
      const ref = row.ref;
      const dateRange = cardRange(ref.card);
      const labelNode = h(
        "button",
        {
          type: "button",
          class: "sp-gantt-row-label sp-gantt-task-label",
          onclick: (event: MouseEvent) => openCard(ref, event),
        },
        [h("span", { class: "sp-gantt-task-title" }, cardTitle(ref.card))],
      );
      const trackChildren: Child[] = dateRange
        ? [makeBar(ref, dateRange, range.startSerial, pxPerDay)]
        : [h("span", { class: "sp-gantt-no-dates" }, t("sp.noDates"))];
      return h(
        "div",
        {
          class: "sp-gantt-row sp-gantt-task-row",
          "data-card-id": ref.card.id,
          style: `height:${ROW_H}px;`,
        },
        [
          labelNode,
          h(
            "div",
            {
              class: "sp-gantt-row-track",
              style: `width:${totalWidth}px;`,
            },
            trackChildren,
          ),
        ],
      );
    });

    const depNodes: Element[] = [];
    for (const group of groups) {
      for (const ref of group.tasks) {
        const target = taskPos.get(ref.card.id);
        if (!target) continue;
        for (const depId of ref.card.dependsOn ?? []) {
          const source = taskPos.get(depId);
          if (!source) continue;
          const x1 = (source.endSerial - range.startSerial + 1) * pxPerDay;
          const y1 = source.top + source.height / 2;
          const x2 = (target.startSerial - range.startSerial) * pxPerDay;
          const y2 = target.top + target.height / 2;
          const forward = x2 >= x1 + 8;
          const elbow = forward ? x1 + 8 : x1 + 8;
          const d = `M ${x1} ${y1} H ${elbow} V ${y2} H ${x2}`;
          const arrow = forward
            ? `${x2},${y2} ${x2 - 6},${y2 - 3.5} ${x2 - 6},${y2 + 3.5}`
            : `${x2},${y2} ${x2 + 6},${y2 - 3.5} ${x2 + 6},${y2 + 3.5}`;
          depNodes.push(
            h("path", { d, class: "sp-gantt-dep", fill: "none" }),
            h("polygon", { points: arrow, class: "sp-gantt-dep-arrow" }),
          );
        }
      }
    }

    const todaySerial = serialOf(startOfDay(new Date()));
    const todayInside =
      todaySerial >= range.startSerial && todaySerial < range.endSerial;
    const todayLine = todayInside
      ? h("div", {
          class: "sp-gantt-today",
          style: `left:calc(var(--sp-gantt-label-w) + ${
            (todaySerial - range.startSerial + 0.5) * pxPerDay
          }px);`,
        })
      : null;

    const grid = h(
      "div",
      { class: "sp-gantt-grid", "aria-hidden": "true" },
      cells.map((cell) =>
        h("div", {
          class: "sp-gantt-grid-col",
          style: `width:${cell.width}px;`,
        }),
      ),
    );

    const header = h("div", { class: "sp-gantt-header" }, [
      h("div", { class: "sp-gantt-corner" }, t("sp.cards")),
      h(
        "div",
        {
          class: "sp-gantt-header-track",
          style: `width:${totalWidth}px;`,
        },
        cells.map((cell) =>
          h(
            "div",
            {
              class: "sp-gantt-header-cell",
              style: `width:${cell.width}px;`,
            },
            cell.label,
          ),
        ),
      ),
    ]);

    const depsSvg =
      depNodes.length > 0
        ? h(
            "svg",
            {
              class: "sp-gantt-deps",
              width: String(totalWidth),
              height: String(bodyHeight),
              viewBox: `0 0 ${totalWidth} ${bodyHeight}`,
              "aria-hidden": "true",
            },
            depNodes,
          )
        : null;

    const inner = h(
      "div",
      {
        class: "sp-gantt-inner",
        style: `--sp-gantt-track-w:${totalWidth}px;`,
      },
      [
        header,
        h(
          "div",
          {
            class: "sp-gantt-body",
            style: `width:calc(var(--sp-gantt-label-w) + ${totalWidth}px); height:${bodyHeight}px;`,
          },
          [grid, depsSvg, todayLine, ...rowNodes],
        ),
      ],
    );

    const scroller = h(
      "div",
      { class: "sp-gantt-scroll", tabindex: "0" },
      inner,
    ) as HTMLElement;
    scrollEl = scroller;
    return scroller;
  };

  const toolbar = h("div", { class: "sp-gantt-toolbar" }, [
    title != null && title !== false
      ? h("span", { class: "sp-gantt-title" }, title)
      : null,
    h("span", { class: "sp-gantt-spacer" }),
    Select({
      items: [
        { value: "day", label: t("sp.ganttDay")() },
        { value: "week", label: t("sp.ganttWeek")() },
        { value: "month", label: t("sp.ganttMonth")() },
        { value: "quarter", label: t("sp.ganttQuarter")() },
      ],
      value: () => scaleState.read(),
      onValueChange: (value: string) => scaleState.write(value as GanttScale),
      placeholder: t("sp.ganttScale")(),
      size: "sm",
      class: "sp-gantt-select sp-gantt-scale",
      "aria-label": t("sp.ganttScale"),
    }),
    Select({
      items: [
        { value: "column", label: t("sp.ganttGroupColumn")() },
        { value: "assignee", label: t("sp.ganttGroupAssignee")() },
        { value: "priority", label: t("sp.ganttGroupPriority")() },
        { value: "label", label: t("sp.ganttGroupLabel")() },
      ],
      value: () => groupState.read(),
      onValueChange: (value: string) => groupState.write(value as GanttGroupBy),
      placeholder: t("sp.ganttGroup")(),
      size: "sm",
      class: "sp-gantt-select sp-gantt-group-by",
      "aria-label": t("sp.ganttGroup"),
    }),
    Button(
      {
        variant: "outline",
        size: "sm",
        class: "sp-gantt-today-btn",
        onclick: () => {
          if (!scrollEl) return;
          const todaySerial = serialOf(startOfDay(new Date()));
          const x = (todaySerial - viewInfo.startSerial) * viewInfo.pxPerDay;
          scrollEl.scrollTo({ left: Math.max(0, x - 100), behavior: "smooth" });
        },
      },
      t("sp.today"),
    ),
  ]);

  const root = h(
    "div",
    {
      ...rest,
      class: mergeClass("sp-gantt", cls),
    },
    [
      toolbar,
      h("div", { class: "sp-gantt-view" }, () => renderTimeline()),
    ],
  ) as HTMLElement;

  onCleanup(root, () => {
    dragCleanup?.();
    dragCleanup = null;
  });

  return root;
}
