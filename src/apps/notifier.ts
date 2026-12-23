import { h, signal } from "sigpro";
import { cn } from "../core/cn.ts";
import { locale, t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Icon } from "../components/icon.ts";
import { Input } from "../components/input.ts";
import { Select } from "../components/select.ts";
import { Tag } from "../components/tag.ts";
import { NotifierEngine } from "./notifier-engine.ts";
import {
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
  /** Initial interruption policy. Default "available". */
  defaultMode?: NotifierMode;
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
    defaultMode = "available",
    title,
    class: cls,
  } = props;

  const engine = new NotifierEngine(sources, { mode: defaultMode });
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
    queueMicrotask(() => centerPanel?.focus());
  }

  function closeAll(): void {
    feedback(null);
    stage("closed");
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
    return error || L("sp.notifier.error.generic");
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
    feedback({ kind: "info", text: L("sp.notifier.feedback.markedAllRead") });
  }

  function actionButton(notice: NotifierNotice, action: NotifierAction, prominent = false): Element {
    const key = `${notice.id}:${action.id}`;
    const suggested = notice.suggestion?.actionId === action.id;
    return h(
      "button",
      {
        type: "button",
        class: cn(
          "sp-notifier-btn",
          (prominent || action.primary || suggested) && "is-primary",
          suggested && "is-suggested",
        ),
        disabled: () => pending() === key || notice.status !== "active",
        onclick: () => runAction(notice, action),
      },
      pending() === key ? h("span", { class: "sp-notifier-spinner" }) : null,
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
        menuItem(L("sp.notifier.action.snooze1h"), () => engine.snooze(notice.id, Date.now() + 60 * MIN)),
        menuItem(L("sp.notifier.action.snooze4h"), () => engine.snooze(notice.id, Date.now() + 240 * MIN)),
        menuItem(
          notice.unread ? L("sp.notifier.action.markRead") : L("sp.notifier.action.markUnread"),
          () => engine.setRead(notice.id, notice.unread),
        ),
        menuItem(L("sp.notifier.action.dismiss"), () => {
          engine.done(notice.id);
          removePeek(notice.id);
        }),
      );
    } else if (notice.status === "snoozed") {
      items.push(
        menuItem(L("sp.notifier.action.wake"), () => engine.wake(notice.id)),
        menuItem(L("sp.notifier.action.dismiss"), () => engine.done(notice.id)),
      );
    } else {
      items.push(menuItem(L("sp.notifier.action.restore"), () => engine.restore(notice.id)));
    }
    return h(
      "details",
      { class: "sp-notifier-menu" },
      h(
        "summary",
        { class: "sp-notifier-menu-trigger", "aria-label": L("sp.notifier.action.more"), title: L("sp.notifier.action.more") },
        Icon({ name: "more-horizontal", size: 16 }),
      ),
      h("div", { class: "sp-notifier-menu-list" }, ...items),
    );
  }

  /* ------------------------------- Rendering ------------------------------- */

  function sourceChip(notice: NotifierNotice): Element {
    return h(
      "span",
      {
        class: "sp-notifier-source",
        style: { "--notifier-source-color": notice.sourceColor ?? "var(--info)" },
      },
      h("span", { class: "sp-notifier-source-icon" }, Icon({ name: notice.sourceIcon ?? "inbox", size: 13 })),
      h("span", {}, notice.sourceName),
    );
  }

  function noticeMainContent(notice: NotifierNotice, showReason: boolean): Element[] {
    const tags: Element[] = [];
    if (notice.priority === "critical" || notice.priority === "high") {
      tags.push(Tag({ variant: PRIORITY_VARIANT[notice.priority] }, L(`sp.notifier.${notice.priority}`)));
    }
    if (notice.status === "snoozed") tags.push(Tag({ variant: "secondary" }, L("sp.notifier.snoozed")));
    if (notice.status === "done") tags.push(Tag({ variant: "success" }, L("sp.notifier.done")));
    const meta: Element[] = [
      sourceChip(notice),
      h("time", { datetime: notice.updatedAt }, formatMoment(notice.updatedAt)),
    ];
    if (notice.status === "active" && notice.unread) {
      meta.push(h("span", { class: "sp-notifier-unread-dot", title: L("sp.notifier.unread") }));
    }
    if (notice.updates > 1) {
      meta.push(h("span", { class: "sp-notifier-updates" }, L("sp.notifier.updates", { count: notice.updates })));
    }
    const reasonAction =
      showReason && notice.suggestion
        ? notice.actions.find((action) => action.id === notice.suggestion?.actionId)
        : undefined;
    return [
      h("div", { class: "sp-notifier-item-head" }, h("div", { class: "sp-notifier-item-meta" }, ...meta), ...tags),
      h("div", { class: "sp-notifier-item-title" }, notice.title),
      notice.body ? h("div", { class: "sp-notifier-item-body" }, notice.body) : null,
      notice.suggestion && reasonAction
        ? h(
            "div",
            { class: "sp-notifier-reason" },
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
            class: "sp-notifier-item-main is-button",
            onclick: () => openNotice(notice),
          },
          ...content,
        )
      : h("div", { class: "sp-notifier-item-main" }, ...content);
    const actions: Element[] = [];
    if (notice.status === "active") {
      for (const action of notice.actions) actions.push(actionButton(notice, action));
    }
    actions.push(renderMenu(notice));
    return h(
      "article",
      {
        class: cn(
          "sp-notifier-item",
          notice.status === "active" && notice.unread && "is-unread",
          notice.status === "snoozed" && "is-snoozed",
          notice.status === "done" && "is-done",
        ),
      },
      head,
      h("div", { class: "sp-notifier-item-actions" }, ...actions),
    );
  }

  function renderFeedback(): Element | null {
    const value = feedback();
    if (!value) return null;
    return h(
      "div",
      {
        class: cn("sp-notifier-feedback", value.kind === "error" && "is-error"),
        role: value.kind === "error" ? "alert" : "status",
      },
      Icon({ name: value.kind === "error" ? "circle-alert" : "circle-check", size: 14 }),
      h("span", {}, value.text),
    );
  }

  function renderEmpty(filtered = false): Element {
    return h(
      "div",
      { class: "sp-notifier-empty" },
      Icon({ name: "circle-check", size: 28 }),
      h("strong", {}, filtered ? L("sp.notifier.emptyFiltered") : L("sp.notifier.empty")),
      filtered ? null : h("span", {}, L("sp.notifier.emptyHint")),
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
      { class: "sp-notifier-recommend" },
      h(
        "div",
        { class: "sp-notifier-recommend-head" },
        h(
          "span",
          { class: "sp-notifier-recommend-label" },
          Icon({ name: "star", size: 13 }),
          L("sp.notifier.recommended"),
        ),
        sourceChip(notice),
      ),
      h("strong", { class: "sp-notifier-recommend-title" }, notice.title),
      h("p", { class: "sp-notifier-recommend-reason" }, notice.suggestion?.reason),
      h(
        "div",
        { class: "sp-notifier-recommend-actions" },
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
      { class: "sp-notifier-peek", role: "status" },
      h(
        "div",
        { class: "sp-notifier-peek-top" },
        h("span", { class: "sp-notifier-peek-kicker" }, L("sp.notifier.title")),
        h(
          "button",
          {
            type: "button",
            class: "sp-notifier-peek-close",
            "aria-label": L("sp.notifier.action.dismissPeek"),
            title: L("sp.notifier.action.dismissPeek"),
            onclick: () => removePeek(notice.id),
          },
          Icon({ name: "x", size: 15 }),
        ),
      ),
      notice.target
        ? h("button", { type: "button", class: "sp-notifier-peek-main", onclick: () => openNotice(notice) }, ...content)
        : h("div", { class: "sp-notifier-peek-main" }, ...content),
      suggested
        ? h("div", { class: "sp-notifier-peek-actions" }, actionButton(notice, suggested, true))
        : null,
    );
  }

  function renderShortcuts(): Element | null {
    if (!shortcuts.length) return null;
    return h(
      "div",
      { class: "sp-notifier-shortcuts" },
      h("div", { class: "sp-notifier-shortcuts-label" }, L("sp.notifier.shortcuts")),
      h(
        "div",
        { class: "sp-notifier-shortcuts-row" },
        ...shortcuts.map((shortcut) => {
          const inner = [
            h(
              "span",
              {
                class: "sp-notifier-shortcut-icon",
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
                  class: "sp-notifier-shortcut",
                  href: shortcut.href,
                  target: "_blank",
                  rel: "noopener noreferrer",
                },
                ...inner,
              )
            : h(
                "button",
                { type: "button", class: "sp-notifier-shortcut", onclick: () => shortcut.onSelect?.() },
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
          { class: "sp-notifier-compact-foot" },
          h("button", { type: "button", class: "sp-notifier-linkbtn", onclick: openFull }, L("sp.notifier.viewAll")),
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
        { class: "sp-notifier-list", role: "list" },
        ...rest.map((notice) => renderNotice(notice)),
      ),
      renderShortcuts(),
      h(
        "div",
        { class: "sp-notifier-compact-foot" },
        snap.unreadCount > 0
          ? h("button", { type: "button", class: "sp-notifier-linkbtn", onclick: markAllRead }, L("sp.notifier.markAllRead"))
          : null,
        h(
          "button",
          { type: "button", class: "sp-notifier-linkbtn is-strong", onclick: openFull },
          L("sp.notifier.viewAll"),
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
      { class: "sp-notifier-filters", role: "group", "aria-label": L("sp.notifier.title") },
      ...filters.map((value) =>
        h(
          "button",
          {
            type: "button",
            class: () => cn("sp-notifier-filter", filter() === value && "is-active"),
            "aria-pressed": () => String(filter() === value),
            onclick: () => filter(value),
          },
          L(`sp.notifier.filter.${value}`),
          h("span", { class: "sp-notifier-filter-count" }, String(counts[value])),
        ),
      ),
    );
  }

  function renderFullList(): Element | Element[] {
    const notices = fullFilteredNotices();
    if (!notices.length) return renderEmpty(true);
    return h(
      "div",
      { class: "sp-notifier-list is-full", role: "list" },
      ...notices.map((notice) => renderNotice(notice)),
    );
  }

  /* -------------------------------- Controls ------------------------------- */

  function modeSelect(): Element {
    return Select({
      items: () => [
        { value: "available", label: L("sp.notifier.mode.available") },
        { value: "focus", label: L("sp.notifier.mode.focus") },
        { value: "paused", label: L("sp.notifier.mode.paused") },
      ],
      value: () => snapshot().mode,
      size: "sm",
      class: "sp-notifier-mode-select",
      "aria-label": L("sp.notifier.mode"),
      onValueChange: (value) => engine.setMode(value as NotifierMode),
    });
  }

  const policyLine = h(
    "div",
    { class: "sp-notifier-policy" },
    () => {
      const mode = snapshot().mode;
      return [
        h("span", { class: "sp-notifier-policy-dot", "data-mode": mode }),
        h("span", {}, L(`sp.notifier.policy.${mode}`)),
      ];
    },
  );

  const compactHeader = h(
    "header",
    { class: "sp-notifier-head" },
    h(
      "div",
      { class: "sp-notifier-brand" },
      h("span", { class: "sp-notifier-brand-mark" }, Icon({ name: "inbox", size: 18 })),
      h(
        "div",
        { class: "sp-notifier-brand-text" },
        h("strong", {}, title ?? L("sp.notifier.title")),
        h(
          "span",
          { class: "sp-notifier-brand-sub" },
          () => {
            const count = snapshot().unreadCount;
            return count > 0 ? `${count} ${L("sp.notifier.filter.unread").toLowerCase()}` : L("sp.notifier.empty");
          },
        ),
      ),
    ),
    h(
      "div",
      { class: "sp-notifier-head-tools" },
      modeSelect(),
      h(
        "button",
        {
          type: "button",
          class: "sp-notifier-iconbtn",
          "aria-label": L("sp.notifier.close"),
          title: L("sp.notifier.close"),
          onclick: closeAll,
        },
        Icon({ name: "x", size: 16 }),
      ),
    ),
  );

  const compactPanelEl = h(
    "section",
    {
      class: "sp-notifier-panel",
      role: "dialog",
      "aria-label": title ?? L("sp.notifier.title"),
      tabindex: "-1",
    },
    compactHeader,
    policyLine,
    h("div", { class: "sp-notifier-compact-body" }, () => renderCompactBody()),
  );

  const fullSearch = Input({
    type: "search",
    size: "sm",
    value: query,
    placeholder: L("sp.notifier.search"),
    "aria-label": L("sp.notifier.search"),
    oninput: (event: Event) => query((event.target as HTMLInputElement).value),
  });

  const fullSourceSelect = Select({
    items: () => [
      { value: "all", label: L("sp.notifier.allSources") },
      ...sources.map((source) => ({ value: source.id, label: source.name })),
    ],
    value: sourceFilter,
    size: "sm",
    class: "sp-notifier-source-select",
    "aria-label": L("sp.notifier.sourceFilter"),
    onValueChange: (value) => sourceFilter(value),
  });

  const centerEl = h(
    "section",
    {
      class: "sp-notifier-center",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": L("sp.notifier.centerTitle"),
      tabindex: "-1",
    },
    h(
      "header",
      { class: "sp-notifier-center-head" },
      h(
        "div",
        { class: "sp-notifier-center-title" },
        h(
          "button",
          {
            type: "button",
            class: "sp-notifier-iconbtn",
            "aria-label": L("sp.notifier.back"),
            title: L("sp.notifier.back"),
            onclick: () => {
              feedback(null);
              stage("compact");
              queueMicrotask(() => compactPanel?.focus());
            },
          },
          Icon({ name: "chevron-left", size: 16 }),
        ),
        h("span", { class: "sp-notifier-brand-mark" }, Icon({ name: "inbox", size: 18 })),
        h("h2", {}, L("sp.notifier.centerTitle")),
      ),
      h(
        "div",
        { class: "sp-notifier-head-tools" },
        h(
          "button",
          {
            type: "button",
            class: "sp-notifier-textbtn",
            disabled: () => snapshot().unreadCount === 0,
            onclick: markAllRead,
          },
          L("sp.notifier.markAllRead"),
        ),
        modeSelect(),
        h(
          "button",
          {
            type: "button",
            class: "sp-notifier-iconbtn",
            "aria-label": L("sp.notifier.close"),
            title: L("sp.notifier.close"),
            onclick: closeAll,
          },
          Icon({ name: "x", size: 16 }),
        ),
      ),
    ),
    h("div", { class: "sp-notifier-center-feedback" }, () => renderFeedback()),
    h(
      "div",
      { class: "sp-notifier-toolbar" },
      h("div", { class: "sp-notifier-toolbar-search" }, fullSearch),
      fullSourceSelect,
    ),
    h("div", { class: "sp-notifier-filterbar" }, () => renderFullFilters()),
    h("div", { class: "sp-notifier-center-list" }, () => renderFullList()),
  );

  const overlayEl = h(
    "div",
    {
      class: "sp-notifier-overlay",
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
      class: () => cn("sp-notifier-bubble", snapshot().criticalUnread > 0 && "has-critical"),
      "aria-label": () => {
        const snap = snapshot();
        return snap.unreadCount
          ? L("sp.notifier.bubbleLabel", { count: snap.unreadCount })
          : L("sp.notifier.bubbleLabelEmpty");
      },
      "aria-haspopup": "dialog",
      "aria-expanded": () => String(stage() !== "closed"),
      title: L("sp.notifier.title"),
      onclick: () => (stage() === "closed" ? openCompact() : closeAll()),
    },
    Icon({ name: "inbox", size: 24 }),
    h("span", { class: "sp-notifier-badge", "aria-hidden": "true" }, () => {
      const count = snapshot().unreadCount;
      return count > 99 ? "99+" : count ? String(count) : "";
    }),
    h("span", { class: "sp-notifier-mode-ring", "aria-hidden": "true" }),
  );

  const peekLayer = h("div", { class: "sp-notifier-peeks", "aria-live": "polite" }, () =>
    peeks().map(renderPeek),
  );

  root = h(
    "div",
    {
      class: () =>
        cn(
          "sp-notifier",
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
