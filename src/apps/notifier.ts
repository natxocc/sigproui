import { effect, h, signal, untrack } from "ignajs";
import type { PropValue } from "ignajs";
import { readProp } from "../core/props.ts";
import { cn } from "../core/cn.ts";
import { locale, t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Icon } from "../components/icon.ts";
import { Indicator } from "../components/indicator.ts";
import { Input } from "../components/input.ts";
import { Select } from "../components/select.ts";
import { Tag } from "../components/tag.ts";
import { NotifierEngine } from "./notifier-engine.ts";
import {
  NOTIFIER_MODES,
  notifierCounts,
  notifierFilterMatches,
} from "./notifier-model.ts";
import type {
  NotifierAction,
  NotifierFilter,
  NotifierMode,
  NotifierNotice,
  NotifierPriority,
  NotifierShortcut,
  NotifierSource,
  NotifierTarget,
} from "./notifier-model.ts";
import "./notifier-lang.ts";

export interface NotifierProps {
  /** Apps that can raise notices. The component never imports them. */
  sources: NotifierSource[];
  /** Deep-link handler owned by the host. */
  onOpen?: (target: NotifierTarget, notice: NotifierNotice) => void;
  /** Quick-access shortcuts shown in the compact panel. */
  shortcuts?: NotifierShortcut[];
  position?: "bottom-right" | "bottom-left";
  /** Initial interruption policy. Default "online". */
  defaultMode?: NotifierMode;
  /** Controlled presence/mode. When provided it overrides the internal selector state. */
  mode?: PropValue<NotifierMode>;
  /** Called when the user picks another presence/mode in the Notifier menu. */
  onModeChange?: (mode: NotifierMode) => void;
  /** Controlled full notification centre. Setting true opens the full panel; closing calls onOpenChange(false). */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  /** Size of the unread badge on the floating bubble. Default "default" (21px). */
  badgeSize?: "sm" | "default" | "lg";
  title?: string;
  class?: string | (() => string | undefined);
}

type Stage = "closed" | "compact" | "full";
type Feedback = { kind: "info" | "error"; text: string };

const L = (key: string, vars?: Record<string, string | number>): string => t(key, vars)();
const MIN = 60 * 1000;

const PRIORITY_VARIANT: Record<NotifierPriority, "error" | "warning" | "secondary" | "outline"> = {
  critical: "error",
  high: "warning",
  normal: "secondary",
  low: "outline",
};

const PEEK_MS = 9000;
const TICK_MS = 15000;

function formatMoment(value: string): string {
  const date = new Date(value);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  return date.toLocaleString(locale(), {
    ...(sameDay ? {} : { month: "short", day: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * A single cross-app notification and action center.
 *
 * Closed: a floating bubble with the pending count. Compact: a small panel
 * with the recommended next step and urgent notices. Full: the same component
 * expands into the notification center with history, filters and search.
 */
export function Notifier(props: NotifierProps): Element {
  const {
    sources,
    onOpen,
    shortcuts = [],
    position = "bottom-right",
    defaultMode = "online",
    mode: controlledMode,
    onModeChange,
    open,
    onOpenChange,
    badgeSize = "default",
    title,
    class: cls,
  } = props;

  const engine = new NotifierEngine(sources, { mode: readProp(controlledMode) ?? defaultMode });
  const snapshot = signal(engine.snapshot());
  const stage = signal<Stage>("closed");
  const peeks = signal<NotifierNotice[]>([]);
  const pending = signal<string | null>(null);
  const feedback = signal<Feedback | null>(null);
  const filter = signal<NotifierFilter>("all");
  const sourceFilter = signal<string>("all");
  const query = signal("");

  const peekTimers = new Map<string, ReturnType<typeof setTimeout>>();
  let compactPanel: HTMLElement | null = null;
  let centerPanel: HTMLElement | null = null;
  let bubbleEl: HTMLButtonElement | null = null;
  let root: Element;

  /* ------------------------------- Peeks ---------------------------------- */

  function clearPeekTimer(id: string): void {
    const timer = peekTimers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      peekTimers.delete(id);
    }
  }

  function removePeek(id: string): void {
    clearPeekTimer(id);
    const current = peeks();
    if (current.some((notice) => notice.id === id)) {
      peeks(current.filter((notice) => notice.id !== id));
    }
  }

  function clearPeeks(): void {
    for (const timer of peekTimers.values()) clearTimeout(timer);
    peekTimers.clear();
    if (peeks().length) peeks([]);
  }

  function addPeek(notice: NotifierNotice): void {
    if (stage() !== "closed") return;
    const existing = peeks().filter((item) => item.id !== notice.id);
    const next = [notice, ...existing];
    while (next.length > 2) {
      const dropped = next.pop();
      if (dropped) clearPeekTimer(dropped.id);
    }
    peeks(next);
    clearPeekTimer(notice.id);
    peekTimers.set(
      notice.id,
      setTimeout(() => removePeek(notice.id), notice.priority === "critical" ? PEEK_MS + 3000 : PEEK_MS),
    );
  }

  /* ------------------------------ Navigation ------------------------------- */

  function openNotice(notice: NotifierNotice): void {
    if (notice.status !== "active") return;
    const target = notice.target;
    engine.setRead(notice.id, true);
    removePeek(notice.id);
    if (stage() === "compact") stage("closed");
    if (!target) return;
    if (onOpen) {
      onOpen(target, notice);
    } else if (target.href && typeof window !== "undefined") {
      window.open(target.href, "_blank", "noopener,noreferrer");
    }
  }

  function openCompact(): void {
    clearPeeks();
    feedback(null);
    stage("compact");
    queueMicrotask(() => compactPanel?.focus());
  }

  function openFull(): void {
    clearPeeks();
    feedback(null);
    stage("full");
    onOpenChange?.(true);
    queueMicrotask(() => centerPanel?.focus());
  }

  function closeAll(): void {
    const wasOpen = stage() !== "closed";
    feedback(null);
    stage("closed");
    if (wasOpen) onOpenChange?.(false);
    queueMicrotask(() => bubbleEl?.focus());
  }

  function handleEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || stage() === "closed") return;
    event.preventDefault();
    if (stage() === "full") {
      feedback(null);
      stage("compact");
      queueMicrotask(() => compactPanel?.focus());
    } else {
      closeAll();
    }
  }

  /* -------------------------------- Actions -------------------------------- */

  function errorText(error?: string): string {
    return error || L("ig.notifier.error.generic");
  }

  function runAction(notice: NotifierNotice, action: NotifierAction): void {
    if (action.kind === "open") {
      openNotice(notice);
      return;
    }
    const key = `${notice.id}:${action.id}`;
    if (pending()) return;
    pending(key);
    feedback(null);
    void engine.act(notice.id, action.id).then((result) => {
      pending(null);
      if (!result.ok) {
        feedback({ kind: "error", text: errorText(result.error) });
        return;
      }
      removePeek(notice.id);
      if (result.message) feedback({ kind: "info", text: result.message });
    });
  }

  function markAllRead(): void {
    engine.markAllRead();
    feedback({ kind: "info", text: L("ig.notifier.feedback.markedAllRead") });
  }

  function actionButton(notice: NotifierNotice, action: NotifierAction, prominent = false): Element {
    const key = `${notice.id}:${action.id}`;
    const suggested = notice.suggestion?.actionId === action.id;
    return h(
      "button",
      {
        type: "button",
        class: cn(
          "ig-notifier-btn",
          (prominent || action.primary || suggested) && "is-primary",
          suggested && "is-suggested",
        ),
        disabled: () => pending() === key || notice.status !== "active",
        onclick: () => runAction(notice, action),
      },
      pending() === key ? h("span", { class: "ig-notifier-spinner" }) : null,
      action.label,
    );
  }

  function menuItem(label: string, fn: () => void): Element {
    return h(
      "button",
      {
        type: "button",
        onclick: (event: Event) => {
          (event.currentTarget as HTMLElement).closest("details")?.removeAttribute("open");
          fn();
        },
      },
      label,
    );
  }

  function renderMenu(notice: NotifierNotice): Element {
    const items: Element[] = [];
    if (notice.status === "active") {
      items.push(
        menuItem(L("ig.notifier.action.snooze1h"), () => engine.snooze(notice.id, Date.now() + 60 * MIN)),
        menuItem(L("ig.notifier.action.snooze4h"), () => engine.snooze(notice.id, Date.now() + 240 * MIN)),
        menuItem(
          notice.unread ? L("ig.notifier.action.markRead") : L("ig.notifier.action.markUnread"),
          () => engine.setRead(notice.id, notice.unread),
        ),
        menuItem(L("ig.notifier.action.dismiss"), () => {
          engine.done(notice.id);
          removePeek(notice.id);
        }),
      );
    } else if (notice.status === "snoozed") {
      items.push(
        menuItem(L("ig.notifier.action.wake"), () => engine.wake(notice.id)),
        menuItem(L("ig.notifier.action.dismiss"), () => engine.done(notice.id)),
      );
    } else {
      items.push(menuItem(L("ig.notifier.action.restore"), () => engine.restore(notice.id)));
    }
    return h(
      "details",
      { class: "ig-notifier-menu" },
      h(
        "summary",
        { class: "ig-notifier-menu-trigger", "aria-label": L("ig.notifier.action.more"), title: L("ig.notifier.action.more") },
        Icon({ name: "more-horizontal", size: 16 }),
      ),
      h("div", { class: "ig-notifier-menu-list" }, ...items),
    );
  }

  /* ------------------------------- Rendering ------------------------------- */

  function sourceChip(notice: NotifierNotice): Element {
    return h(
      "span",
      {
        class: "ig-notifier-source",
        style: { "--notifier-source-color": notice.sourceColor ?? "var(--info)" },
      },
      h("span", { class: "ig-notifier-source-icon" }, Icon({ name: notice.sourceIcon ?? "inbox", size: 13 })),
      h("span", {}, notice.sourceName),
    );
  }

  function noticeMainContent(notice: NotifierNotice, showReason: boolean): Element[] {
    const tags: Element[] = [];
    if (notice.priority === "critical" || notice.priority === "high") {
      tags.push(Tag({ variant: PRIORITY_VARIANT[notice.priority] }, L(`ig.notifier.${notice.priority}`)));
    }
    if (notice.status === "snoozed") tags.push(Tag({ variant: "secondary" }, L("ig.notifier.snoozed")));
    if (notice.status === "done") tags.push(Tag({ variant: "success" }, L("ig.notifier.done")));
    const meta: Element[] = [
      sourceChip(notice),
      h("time", { datetime: notice.updatedAt }, formatMoment(notice.updatedAt)),
    ];
    if (notice.status === "active" && notice.unread) {
      meta.push(h("span", { class: "ig-notifier-unread-dot", title: L("ig.notifier.unread") }));
    }
    if (notice.updates > 1) {
      meta.push(h("span", { class: "ig-notifier-updates" }, L("ig.notifier.updates", { count: notice.updates })));
    }
    const reasonAction =
      showReason && notice.suggestion
        ? notice.actions.find((action) => action.id === notice.suggestion?.actionId)
        : undefined;
    return [
      h("div", { class: "ig-notifier-item-head" }, h("div", { class: "ig-notifier-item-meta" }, ...meta), ...tags),
      h("div", { class: "ig-notifier-item-title" }, notice.title),
      notice.body ? h("div", { class: "ig-notifier-item-body" }, notice.body) : null,
      notice.suggestion && reasonAction
        ? h(
            "div",
            { class: "ig-notifier-reason" },
            Icon({ name: "star", size: 12 }),
            h("span", {}, notice.suggestion.reason),
          )
        : null,
    ].filter(Boolean) as Element[];
  }

  function renderNotice(notice: NotifierNotice, showReason = true): Element {
    const content = noticeMainContent(notice, showReason);
    const head = notice.status === "active" && notice.target
      ? h(
          "button",
          {
            type: "button",
            class: "ig-notifier-item-main is-button",
            onclick: () => openNotice(notice),
          },
          ...content,
        )
      : h("div", { class: "ig-notifier-item-main" }, ...content);
    const actions: Element[] = [];
    if (notice.status === "active") {
      for (const action of notice.actions) actions.push(actionButton(notice, action));
    }
    actions.push(renderMenu(notice));
    return h(
      "article",
      {
        class: cn(
          "ig-notifier-item",
          notice.status === "active" && notice.unread && "is-unread",
          notice.status === "snoozed" && "is-snoozed",
          notice.status === "done" && "is-done",
        ),
      },
      head,
      h("div", { class: "ig-notifier-item-actions" }, ...actions),
    );
  }

  function renderFeedback(): Element | null {
    const value = feedback();
    if (!value) return null;
    return h(
      "div",
      {
        class: cn("ig-notifier-feedback", value.kind === "error" && "is-error"),
        role: value.kind === "error" ? "alert" : "status",
      },
      Icon({ name: value.kind === "error" ? "circle-alert" : "circle-check", size: 14 }),
      h("span", {}, value.text),
    );
  }

  function renderEmpty(filtered = false): Element {
    return h(
      "div",
      { class: "ig-notifier-empty" },
      Icon({ name: "circle-check", size: 28 }),
      h("strong", {}, filtered ? L("ig.notifier.emptyFiltered") : L("ig.notifier.empty")),
      filtered ? null : h("span", {}, L("ig.notifier.emptyHint")),
    );
  }

  function recommendationFor(notices: NotifierNotice[]): NotifierNotice | null {
    return (
      notices.find(
        (notice) =>
          notice.status === "active" &&
          notice.suggestion &&
          notice.actions.some((action) => action.id === notice.suggestion?.actionId),
      ) ?? null
    );
  }

  function renderRecommendation(notice: NotifierNotice): Element {
    const suggested = notice.actions.find((action) => action.id === notice.suggestion?.actionId);
    const others = notice.actions.filter((action) => action.id !== suggested?.id).slice(0, 1);
    const ordered = [suggested, ...others].filter(Boolean) as NotifierAction[];
    return h(
      "section",
      { class: "ig-notifier-recommend" },
      h(
        "div",
        { class: "ig-notifier-recommend-head" },
        h(
          "span",
          { class: "ig-notifier-recommend-label" },
          Icon({ name: "star", size: 13 }),
          L("ig.notifier.recommended"),
        ),
        sourceChip(notice),
      ),
      h("strong", { class: "ig-notifier-recommend-title" }, notice.title),
      h("p", { class: "ig-notifier-recommend-reason" }, notice.suggestion?.reason),
      h(
        "div",
        { class: "ig-notifier-recommend-actions" },
        ...ordered.map((action) => actionButton(notice, action, true)),
      ),
    );
  }

  function renderPeek(notice: NotifierNotice): Element {
    const suggested =
      notice.actions.find((action) => action.id === notice.suggestion?.actionId) ??
      notice.actions.find((action) => action.primary) ??
      notice.actions[0];
    const content = noticeMainContent(notice, true);
    return h(
      "div",
      { class: "ig-notifier-peek", role: "status" },
      h(
        "div",
        { class: "ig-notifier-peek-top" },
        h("span", { class: "ig-notifier-peek-kicker" }, L("ig.notifier.title")),
        h(
          "button",
          {
            type: "button",
            class: "ig-notifier-peek-close",
            "aria-label": L("ig.notifier.action.dismissPeek"),
            title: L("ig.notifier.action.dismissPeek"),
            onclick: () => removePeek(notice.id),
          },
          Icon({ name: "x", size: 15 }),
        ),
      ),
      notice.target
        ? h("button", { type: "button", class: "ig-notifier-peek-main", onclick: () => openNotice(notice) }, ...content)
        : h("div", { class: "ig-notifier-peek-main" }, ...content),
      suggested
        ? h("div", { class: "ig-notifier-peek-actions" }, actionButton(notice, suggested, true))
        : null,
    );
  }

  function renderShortcuts(): Element | null {
    if (!shortcuts.length) return null;
    return h(
      "div",
      { class: "ig-notifier-shortcuts" },
      h("div", { class: "ig-notifier-shortcuts-label" }, L("ig.notifier.shortcuts")),
      h(
        "div",
        { class: "ig-notifier-shortcuts-row" },
        ...shortcuts.map((shortcut) => {
          const inner = [
            h(
              "span",
              {
                class: "ig-notifier-shortcut-icon",
                style: { "--notifier-source-color": shortcut.color ?? "var(--info)" },
              },
              Icon({ name: shortcut.icon ?? "inbox", size: 15 }),
            ),
            h("span", {}, shortcut.label),
          ];
          return shortcut.href
            ? h(
                "a",
                {
                  class: "ig-notifier-shortcut",
                  href: shortcut.href,
                  target: "_blank",
                  rel: "noopener noreferrer",
                },
                ...inner,
              )
            : h(
                "button",
                { type: "button", class: "ig-notifier-shortcut", onclick: () => shortcut.onSelect?.() },
                ...inner,
              );
        }),
      ),
    );
  }

  /* -------------------------------- Bodies --------------------------------- */

  function renderCompactBody(): Element | Element[] {
    const snap = snapshot();
    const active = snap.notices.filter((notice) => notice.status === "active");
    if (!active.length) {
      return [
        renderFeedback(),
        renderShortcuts(),
        renderEmpty(),
        h(
          "div",
          { class: "ig-notifier-compact-foot" },
          h("button", { type: "button", class: "ig-notifier-linkbtn", onclick: openFull }, L("ig.notifier.viewAll")),
        ),
      ].filter(Boolean) as Element[];
    }
    const recommended = recommendationFor(active);
    const rest = recommended ? active.filter((notice) => notice.id !== recommended.id) : active;
    return [
      renderFeedback(),
      recommended ? renderRecommendation(recommended) : null,
      h(
        "div",
        { class: "ig-notifier-list", role: "list" },
        ...rest.map((notice) => renderNotice(notice)),
      ),
      renderShortcuts(),
      h(
        "div",
        { class: "ig-notifier-compact-foot" },
        snap.unreadCount > 0
          ? h("button", { type: "button", class: "ig-notifier-linkbtn", onclick: markAllRead }, L("ig.notifier.markAllRead"))
          : null,
        h(
          "button",
          { type: "button", class: "ig-notifier-linkbtn is-strong", onclick: openFull },
          L("ig.notifier.viewAll"),
          Icon({ name: "chevron-right", size: 14 }),
        ),
      ),
    ].filter(Boolean) as Element[];
  }

  function fullFilteredNotices(): NotifierNotice[] {
    const q = query().trim().toLowerCase();
    const source = sourceFilter();
    return snapshot().notices.filter((notice) => {
      if (!notifierFilterMatches(notice, filter())) return false;
      if (source !== "all" && notice.sourceId !== source) return false;
      if (!q) return true;
      return [notice.title, notice.body ?? "", notice.sourceName, notice.kind ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }

  function renderFullFilters(): Element {
    const counts = notifierCounts(
      sourceFilter() === "all"
        ? snapshot().notices
        : snapshot().notices.filter((notice) => notice.sourceId === sourceFilter()),
    );
    const filters: NotifierFilter[] = ["all", "pending", "unread", "snoozed", "done"];
    return h(
      "div",
      { class: "ig-notifier-filters", role: "group", "aria-label": L("ig.notifier.title") },
      ...filters.map((value) =>
        h(
          "button",
          {
            type: "button",
            class: () => cn("ig-notifier-filter", filter() === value && "is-active"),
            "aria-pressed": () => String(filter() === value),
            onclick: () => filter(value),
          },
          L(`ig.notifier.filter.${value}`),
          h("span", { class: "ig-notifier-filter-count" }, String(counts[value])),
        ),
      ),
    );
  }

  function renderFullList(): Element | Element[] {
    const notices = fullFilteredNotices();
    if (!notices.length) return renderEmpty(true);
    return h(
      "div",
      { class: "ig-notifier-list is-full", role: "list" },
      ...notices.map((notice) => renderNotice(notice)),
    );
  }

  /* -------------------------------- Controls ------------------------------- */

  function modeSelect(): Element {
    return Select({
      items: () =>
        NOTIFIER_MODES.map((mode) => ({
          value: mode,
          label: L(`ig.notifier.mode.${mode}`),
          icon: Indicator({
            variant: mode === "online" ? "online" : mode === "away" ? "away" : mode === "busy" ? "error" : "offline",
            size: "sm",
            "aria-label": mode,
          }),
        })),
      value: () => snapshot().mode,
      size: "sm",
      class: "ig-notifier-mode-select",
      "aria-label": L("ig.notifier.mode"),
      onValueChange: (value) => {
        const mode = value as NotifierMode;
        engine.setMode(mode);
        onModeChange?.(mode);
      },
    });
  }

  const policyLine = h(
    "div",
    { class: "ig-notifier-policy" },
    () => {
      const mode = snapshot().mode;
      return [
        h("span", { class: "ig-notifier-policy-dot", "data-mode": mode }),
        h("span", {}, L(`ig.notifier.policy.${mode}`)),
      ];
    },
  );

  const compactHeader = h(
    "header",
    { class: "ig-notifier-head" },
    h(
      "div",
      { class: "ig-notifier-brand" },
      h("span", { class: "ig-notifier-brand-mark" }, Icon({ name: "inbox", size: 18 })),
      h(
        "div",
        { class: "ig-notifier-brand-text" },
        h("strong", {}, title ?? L("ig.notifier.title")),
        h(
          "span",
          { class: "ig-notifier-brand-sub" },
          () => {
            const count = snapshot().unreadCount;
            return count > 0 ? `${count} ${L("ig.notifier.filter.unread").toLowerCase()}` : L("ig.notifier.empty");
          },
        ),
      ),
    ),
    h(
      "div",
      { class: "ig-notifier-head-tools" },
      modeSelect(),
      h(
        "button",
        {
          type: "button",
          class: "ig-notifier-iconbtn",
          "aria-label": L("ig.notifier.close"),
          title: L("ig.notifier.close"),
          onclick: closeAll,
        },
        Icon({ name: "x", size: 16 }),
      ),
    ),
  );

  const compactPanelEl = h(
    "section",
    {
      class: "ig-notifier-panel",
      role: "dialog",
      "aria-label": title ?? L("ig.notifier.title"),
      tabindex: "-1",
    },
    compactHeader,
    policyLine,
    h("div", { class: "ig-notifier-compact-body" }, () => renderCompactBody()),
  );

  const fullSearch = Input({
    type: "search",
    size: "sm",
    value: query,
    placeholder: L("ig.notifier.search"),
    "aria-label": L("ig.notifier.search"),
    oninput: (event: Event) => query((event.target as HTMLInputElement).value),
  });

  const fullSourceSelect = Select({
    items: () => [
      { value: "all", label: L("ig.notifier.allSources") },
      ...sources.map((source) => ({ value: source.id, label: source.name })),
    ],
    value: sourceFilter,
    size: "sm",
    class: "ig-notifier-source-select",
    "aria-label": L("ig.notifier.sourceFilter"),
    onValueChange: (value) => sourceFilter(value),
  });

  const centerEl = h(
    "section",
    {
      class: "ig-notifier-center",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": L("ig.notifier.centerTitle"),
      tabindex: "-1",
    },
    h(
      "header",
      { class: "ig-notifier-center-head" },
      h(
        "div",
        { class: "ig-notifier-center-title" },
        h(
          "button",
          {
            type: "button",
            class: "ig-notifier-iconbtn",
            "aria-label": L("ig.notifier.back"),
            title: L("ig.notifier.back"),
            onclick: () => {
              feedback(null);
              stage("compact");
              queueMicrotask(() => compactPanel?.focus());
            },
          },
          Icon({ name: "chevron-left", size: 16 }),
        ),
        h("span", { class: "ig-notifier-brand-mark" }, Icon({ name: "inbox", size: 18 })),
        h("h2", {}, L("ig.notifier.centerTitle")),
      ),
      h(
        "div",
        { class: "ig-notifier-head-tools" },
        h(
          "button",
          {
            type: "button",
            class: "ig-notifier-textbtn",
            disabled: () => snapshot().unreadCount === 0,
            onclick: markAllRead,
          },
          L("ig.notifier.markAllRead"),
        ),
        modeSelect(),
        h(
          "button",
          {
            type: "button",
            class: "ig-notifier-iconbtn",
            "aria-label": L("ig.notifier.close"),
            title: L("ig.notifier.close"),
            onclick: closeAll,
          },
          Icon({ name: "x", size: 16 }),
        ),
      ),
    ),
    h("div", { class: "ig-notifier-center-feedback" }, () => renderFeedback()),
    h(
      "div",
      { class: "ig-notifier-toolbar" },
      h("div", { class: "ig-notifier-toolbar-search" }, fullSearch),
      fullSourceSelect,
    ),
    h("div", { class: "ig-notifier-filterbar" }, () => renderFullFilters()),
    h("div", { class: "ig-notifier-center-list" }, () => renderFullList()),
  );

  const overlayEl = h(
    "div",
    {
      class: "ig-notifier-overlay",
      onclick: (event: Event) => {
        if (event.target === event.currentTarget) closeAll();
      },
    },
    centerEl,
  );

  const bubble = h(
    "button",
    {
      type: "button",
      class: () => cn("ig-notifier-bubble", snapshot().criticalUnread > 0 && "has-critical"),
      "aria-label": () => {
        const snap = snapshot();
        return snap.unreadCount
          ? L("ig.notifier.bubbleLabel", { count: snap.unreadCount })
          : L("ig.notifier.bubbleLabelEmpty");
      },
      "aria-haspopup": "dialog",
      "aria-expanded": () => String(stage() !== "closed"),
      title: L("ig.notifier.title"),
      onclick: () => (stage() === "closed" ? openCompact() : closeAll()),
    },
    Icon({ name: "inbox", size: 24 }),
    h("span", {
      class: cn("ig-notifier-badge", badgeSize !== "default" && `ig-notifier-badge--${badgeSize}`),
      "aria-hidden": "true",
    }, () => {
      const count = snapshot().unreadCount;
      return count > 99 ? "99+" : count ? String(count) : "";
    }),
    h("span", { class: "ig-notifier-mode-ring", "aria-hidden": "true" }),
  );

  const peekLayer = h("div", { class: "ig-notifier-peeks", "aria-live": "polite" }, () =>
    peeks().map(renderPeek),
  );

  root = h(
    "div",
    {
      class: () =>
        cn(
          "ig-notifier",
          position === "bottom-left" ? "is-left" : "is-right",
          stage() === "compact" && "is-compact",
          stage() === "full" && "is-full",
          stage() !== "closed" && "is-open",
          `mode-${snapshot().mode}`,
          typeof cls === "function" ? cls() : cls,
        ),
    },
    peekLayer,
    overlayEl,
    compactPanelEl,
    bubble,
  );

  compactPanel = compactPanelEl as HTMLElement;
  centerPanel = centerEl as HTMLElement;
  bubbleEl = bubble as HTMLButtonElement;

  effect(() => {
    const wanted = readProp(open);
    if (wanted === undefined) return;
    untrack(() => {
      if (wanted && stage() !== "full") openFull();
      else if (!wanted && stage() === "full") closeAll();
    });
  });

  effect(() => {
    const wanted = readProp(controlledMode);
    if (wanted === undefined) return;
    untrack(() => engine.setMode(wanted));
  });

  document.addEventListener("keydown", handleEscape, true);
  const offSnapshot = engine.subscribe(() => {
    const next = engine.snapshot();
    snapshot(next);
    for (const peek of peeks()) {
      const current = next.notices.find((notice) => notice.id === peek.id);
      if (!current || current.status !== "active") removePeek(peek.id);
    }
  });
  const offAlert = engine.onAlert((alert) => addPeek(alert.notice));
  const tickTimer = setInterval(() => engine.tick(), TICK_MS);

  onCleanup(root, () => {
    document.removeEventListener("keydown", handleEscape, true);
    offSnapshot();
    offAlert();
    clearInterval(tickTimer);
    for (const timer of peekTimers.values()) clearTimeout(timer);
    peekTimers.clear();
    engine.dispose();
    void centerPanel;
  });

  return root;
}
