import { h, signal } from "ignajs";
import { cn } from "../core/cn.ts";
import { locale, t } from "../lang/index.ts";
import { onCleanup } from "../primitives/dom.ts";
import { Icon } from "../components/icon.ts";
import {
  notifierMs,
  notifierUnreadCount,
  sortNotifierNotices,
} from "./notifier-model.ts";
import type {
  NotifierAction,
  NotifierNotice,
  NotifierNoticeInput,
  NotifierPriority,
  NotifierSource,
  NotifierTarget,
} from "./notifier-model.ts";
import "./notifier-lang.ts";

export interface NotifierProps {
  /** Apps that can raise notices. Notifier never imports them. */
  sources: NotifierSource[];
  /** Deep-link handler owned by the host. */
  onOpen?: (target: NotifierTarget, notice: NotifierNotice) => void;
  title?: string;
  class?: string | (() => string | undefined);
}

const L = (key: string, vars?: Record<string, string | number>): string => t(key, vars)();
const PRIORITY_VARIANT: Record<NotifierPriority, "error" | "warning" | "secondary" | "outline"> = {
  critical: "error",
  high: "warning",
  normal: "secondary",
  low: "outline",
};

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

function toNotice(source: NotifierSource, input: NotifierNoticeInput): NotifierNotice {
  const created = notifierMs(input.createdAt);
  const updated = input.updatedAt != null ? notifierMs(input.updatedAt) : created;
  const target = input.target
    ? { ...input.target, source: input.target.source ?? source.id }
    : undefined;
  return {
    id: input.id,
    sourceId: source.id,
    sourceName: source.name,
    ...(source.icon ? { sourceIcon: source.icon } : {}),
    ...(source.color ? { sourceColor: source.color } : {}),
    title: input.title,
    ...(input.body ? { body: input.body } : {}),
    ...(input.kind ? { kind: input.kind } : {}),
    priority: input.priority ?? "normal",
    createdAt: new Date(created).toISOString(),
    updatedAt: new Date(updated).toISOString(),
    ...(target ? { target } : {}),
    actions: (input.actions ?? []).map((action) => ({ ...action })),
    unread: input.unread ?? true,
  };
}

/**
 * A notification bell with a dropdown panel.
 *
 * Sources own the notices and their read state. Notifier counts unread items,
 * lists summaries, links each notice to its target and delegates quick actions
 * back to the source. It keeps no local copies, timers or read state.
 */
export function Notifier(props: NotifierProps): Element {
  const { sources, onOpen, title, class: cls } = props;

  const open = signal(false);
  const version = signal(0);
  const pending = signal<string | null>(null);
  const error = signal<string | null>(null);

  const sourceMap = new Map(sources.map((source) => [source.id, source]));
  let root: Element;
  let panelEl: HTMLElement | null = null;
  let triggerEl: HTMLButtonElement | null = null;

  function notices(): NotifierNotice[] {
    version();
    const list: NotifierNotice[] = [];
    for (const source of sources) {
      for (const input of source.list()) list.push(toNotice(source, input));
    }
    return sortNotifierNotices(list);
  }

  function clearError(): void {
    if (error()) error(null);
  }

  function toggle(): void {
    clearError();
    open(!open());
    if (open()) queueMicrotask(() => panelEl?.focus());
  }

  function close(focusTrigger = false): void {
    clearError();
    open(false);
    if (focusTrigger) queueMicrotask(() => triggerEl?.focus());
  }

  function openNotice(notice: NotifierNotice): void {
    const target = notice.target;
    close();
    if (!target) return;
    if (onOpen) {
      onOpen(target, notice);
    } else if (target.href && typeof window !== "undefined") {
      window.open(target.href, "_blank", "noopener,noreferrer");
    }
  }

  async function runAction(notice: NotifierNotice, action: NotifierAction): Promise<void> {
    const key = `${notice.sourceId}:${notice.id}:${action.id}`;
    if (pending()) return;
    pending(key);
    clearError();
    try {
      const source = sourceMap.get(notice.sourceId);
      if (!source?.execute) throw new Error(L("ig.notifier.error.generic"));
      await source.execute(notice, action);
    } catch (cause) {
      error(cause instanceof Error && cause.message ? cause.message : L("ig.notifier.error.generic"));
    } finally {
      pending(null);
    }
  }

  function renderSource(notice: NotifierNotice): Element {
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

  function renderAction(notice: NotifierNotice, action: NotifierAction): Element {
    const key = `${notice.sourceId}:${notice.id}:${action.id}`;
    const busy = () => pending() === key;
    return h(
      "button",
      {
        type: "button",
        class: cn("ig-notifier-btn", action.primary && "is-primary"),
        disabled: () => pending() !== null || !sourceMap.get(notice.sourceId)?.execute,
        onclick: () => void runAction(notice, action),
      },
      () => (busy() ? h("span", { class: "ig-notifier-spinner" }) : action.icon ? Icon({ name: action.icon, size: 13 }) : null),
      action.label,
    );
  }

  function renderNotice(notice: NotifierNotice): Element {
    const target = notice.target;
    const clickable = Boolean(target && (onOpen || target.href));
    const meta = h(
      "div",
      { class: "ig-notifier-item-meta" },
      renderSource(notice),
      h("time", { datetime: notice.createdAt }, formatMoment(notice.createdAt)),
      notice.unread ? h("span", { class: "ig-notifier-unread-dot", title: L("ig.notifier.unread") }) : null,
    );
    const content = [
      h(
        "div",
        { class: "ig-notifier-item-head" },
        meta,
        notice.priority === "critical" || notice.priority === "high"
          ? h(
              "span",
              { class: cn("ig-notifier-priority", `is-${notice.priority}`) },
              L(`ig.notifier.${notice.priority}`),
            )
          : null,
      ),
      h("div", { class: "ig-notifier-item-title" }, notice.title),
      notice.body ? h("div", { class: "ig-notifier-item-body" }, notice.body) : null,
    ];
    const main = clickable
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
    return h(
      "article",
      { class: cn("ig-notifier-item", notice.unread && "is-unread") },
      main,
      notice.actions.length
        ? h("div", { class: "ig-notifier-item-actions" }, ...notice.actions.map((action) => renderAction(notice, action)))
        : null,
    );
  }

  function renderEmpty(): Element {
    return h(
      "div",
      { class: "ig-notifier-empty" },
      Icon({ name: "bell", size: 26 }),
      h("span", {}, L("ig.notifier.empty")),
    );
  }

  function renderList(): Element | Element[] {
    const list = notices();
    if (!list.length) return renderEmpty();
    return h(
      "div",
      { class: "ig-notifier-list", role: "list" },
      ...list.map((notice) => renderNotice(notice)),
    );
  }

  const panelHeader = h(
    "header",
    { class: "ig-notifier-head" },
    h(
      "div",
      { class: "ig-notifier-brand" },
      h("span", { class: "ig-notifier-brand-mark" }, Icon({ name: "bell", size: 16 })),
      h(
        "div",
        { class: "ig-notifier-brand-text" },
        h("strong", {}, title ?? L("ig.notifier.title")),
        h("span", { class: "ig-notifier-brand-sub" }, () => {
          const count = notifierUnreadCount(notices());
          return count ? L("ig.notifier.unreadCount", { count }) : L("ig.notifier.empty");
        }),
      ),
    ),
    h(
      "button",
      {
        type: "button",
        class: "ig-notifier-iconbtn",
        "aria-label": L("ig.notifier.close"),
        title: L("ig.notifier.close"),
        onclick: () => close(true),
      },
      Icon({ name: "x", size: 16 }),
    ),
  );

  const panel = h(
    "section",
    {
      class: "ig-notifier-panel",
      role: "dialog",
      "aria-label": title ?? L("ig.notifier.title"),
      tabindex: "-1",
    },
    panelHeader,
    () => error()
      ? h(
          "div",
          { class: "ig-notifier-feedback", role: "alert" },
          Icon({ name: "circle-alert", size: 14 }),
          h("span", {}, error()),
        )
      : null,
    h("div", { class: "ig-notifier-body" }, () => renderList()),
  );

  const trigger = h(
    "button",
    {
      type: "button",
      class: "ig-notifier-trigger",
      "aria-label": () => {
        const count = notifierUnreadCount(notices());
        return count
          ? L("ig.notifier.triggerLabel", { count })
          : L("ig.notifier.triggerLabelEmpty");
      },
      "aria-haspopup": "dialog",
      "aria-expanded": () => String(open()),
      title: () => title ?? L("ig.notifier.title"),
      onclick: toggle,
    },
    Icon({ name: "bell", size: 18 }),
    h("span", { class: "ig-notifier-badge", "aria-hidden": "true" }, () => {
      const count = notifierUnreadCount(notices());
      return count > 99 ? "99+" : count ? String(count) : "";
    }),
  );

  root = h(
    "div",
    {
      class: () =>
        cn("ig-notifier", open() && "is-open", typeof cls === "function" ? cls() : cls),
    },
    trigger,
    panel,
  );
  panelEl = panel as HTMLElement;
  triggerEl = trigger as HTMLButtonElement;

  const unsubs: Array<() => void> = [];
  for (const source of sources) {
    const off = source.subscribe?.(() => version(version() + 1));
    if (off) unsubs.push(off);
  }

  const onDocumentClick = (event: Event): void => {
    if (!open()) return;
    const target = event.target as Node | null;
    if (!target || root.contains(target)) return;
    close();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !open()) return;
    event.preventDefault();
    close(true);
  };
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onKeyDown, true);

  onCleanup(root, () => {
    document.removeEventListener("click", onDocumentClick);
    document.removeEventListener("keydown", onKeyDown, true);
    for (const unsub of unsubs.splice(0)) unsub();
  });

  return root;
}
