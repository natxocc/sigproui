import { h, signal } from "@natxocc/sigpro";
import type { PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import { onCleanup } from "../primitives/dom.ts";
import { createPopup } from "./_popup.ts";
import { Button } from "./button.ts";
import { emojiData } from "./emoji-data.ts";
import type { Align, Side } from "../primitives/popper.ts";

export interface EmojiProps {
  /** Called with the picked emoji character. */
  onSelect?: (emoji: string) => void;
  /** @deprecated Use `onSelect`. */
  onPick?: (emoji: string) => void;
  /** Visible grid columns (default: as many as fit the container). */
  columns?: PropValue<number>;
  /** Visible grid rows; the rest scrolls (default: 13rem worth of rows). */
  rows?: PropValue<number>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

export interface EmojiPickerProps {
  /** Called with the picked emoji character. */
  onSelect?: (emoji: string) => void;
  /** @deprecated Use `onSelect`. */
  onPick?: (emoji: string) => void;
  /** Visible grid columns. */
  columns?: PropValue<number>;
  /** Visible grid rows; the rest scrolls. */
  rows?: PropValue<number>;
  /** Anchor element (usually a Button or an Input). Default: icon button. */
  trigger?: Element;
  /** Extra classes on the default 😀 trigger button (ignored when `trigger` is passed). */
  triggerClass?: PropValue<string>;
  /** Close the popup after picking one emoji (default true). Set false to pick several; it then closes on outside click. */
  autoClose?: PropValue<boolean>;
  /** Controlled open state. */
  open?: PropValue<boolean>;
  onOpenChange?: (open: boolean) => void;
  side?: Side;
  align?: Align;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const STORE_KEY = "sigproui:emoji-frequent";
const CELL_REM = 1.65;
/** Cells rendered up front and per scroll batch (the dataset is ~680). */
const INITIAL_CELLS = 120;
const CHUNK_CELLS = 120;

/** Seeds the frequent row until usage history takes over. */
const DEFAULT_FREQUENT = ["😀","😂","🥰","😍","😊","😉","🙏","👍","💪","❤️","🔥","✨","🎉","⭐","💯","✅","❌","❓","😢","😮","🎂","🌈","☀️","🍕"];

function loadCounts(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}"); } catch { return {}; }
}

/**
 * Emoji — plain emoji grid over a curated dataset, with a fixed top row of the
 * most frequently used emojis (usage persisted in localStorage).
 * Base panel: place it inline, or wrap it with `EmojiPicker` for a popup.
 *
 *   Emoji({ columns: 8, rows: 4, onSelect: (e) => appendToInput(e) })
 */
export function Emoji(props: EmojiProps = {}): Element {
  const { onSelect, onPick, columns, rows, class: cls, ...rest } = props;
  const emit = onSelect ?? onPick;

  const counts = signal(loadCounts());

  const pick = (e: string): void => {
    const next = { ...counts(), [e]: (counts()[e] ?? 0) + 1 };
    counts(next);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch {}
    emit?.(e);
  };

  const cell = (emoji: string, option = false): Element =>
    h(
      "button",
      {
        type: "button",
        class: "sp-emoji-cell",
        role: option ? "option" : undefined,
        onclick: () => pick(emoji),
      },
      emoji,
    );

  // Top `columns` by usage (default 10), padded with defaults so the row is
  // never empty and always fits one grid row: no horizontal scrollbar.
  const frequentRow = (): Element[] => {
    const limit = Math.max(1, readProp(columns) ?? 10);
    const top = Object.entries(counts()).sort((a, b) => b[1] - a[1]).map(([e]) => e);
    for (const d of DEFAULT_FREQUENT) if (top.length < limit && !top.includes(d)) top.push(d);
    return top.slice(0, limit).map((e) => cell(e));
  };

  const gridStyle = (): string => {
    const out: string[] = [];
    const cols = readProp(columns);
    const rowCount = readProp(rows);
    if (cols && cols > 0) out.push(`--sp-emoji-cols:${cols}`);
    if (rowCount && rowCount > 0) out.push(`--sp-emoji-max:${rowCount * CELL_REM}rem`);
    return out.join(";");
  };

  // Render the grid in batches: ~680 cells up front is slow to build and paint.
  // Batches are appended imperatively (never re-rendering the list) so the
  // scroll position survives; a sentinel loads the next one as it comes into view.
  const lazy = typeof IntersectionObserver !== "undefined";
  const sentinel = h("div", { class: "sp-emoji-sentinel", "aria-hidden": "true" });
  const initial = lazy ? emojiData.slice(0, INITIAL_CELLS) : emojiData;
  let rendered = initial.length;
  const gridChildren: Element[] = initial.map((entry) => cell(entry, true));
  if (rendered < emojiData.length) gridChildren.push(sentinel);
  const grid = h(
    "div",
    { class: "sp-emoji-grid", role: "listbox" },
    gridChildren,
  ) as HTMLElement;

  const loadMore = (): void => {
    if (rendered >= emojiData.length) return;
    const frag = document.createDocumentFragment();
    for (const entry of emojiData.slice(rendered, rendered + CHUNK_CELLS)) {
      frag.appendChild(cell(entry, true));
    }
    rendered = Math.min(rendered + CHUNK_CELLS, emojiData.length);
    grid.insertBefore(frag, sentinel);
    if (rendered >= emojiData.length) sentinel.remove();
  };

  if (lazy && rendered < emojiData.length) {
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        loadMore();
        // Re-arm: the sentinel moved, and an unchanged intersection state
        // would not fire again.
        io.disconnect();
        if (rendered < emojiData.length) io.observe(sentinel);
      },
      { root: grid, rootMargin: "0px 0px 96px 0px" },
    );
    io.observe(sentinel);
    onCleanup(grid, () => io.disconnect());
  }

  return h(
    "div",
    { ...rest, class: mergeClass("sp-emoji-picker", cls), style: gridStyle },
    [
      h("div", { class: "sp-emoji-frequent" }, frequentRow),
      grid,
    ],
  );
}

/**
 * EmojiPicker — trigger + popup around the Emoji panel.
 *
 *   EmojiPicker({ onSelect: (e) => appendToInput(e) })
 *   EmojiPicker({ autoClose: false, onSelect: accumulate })  // pick several
 */
export function EmojiPicker(props: EmojiPickerProps = {}): Element {
  const {
    trigger,
    triggerClass,
    autoClose = true,
    open,
    onOpenChange,
    side = "bottom",
    align = "start",
    onSelect,
    onPick,
    ...rest
  } = props;
  const emit = onSelect ?? onPick;

  const popup = createPopup({
    trigger:
      trigger ??
      Button({ variant: "outline", size: "icon", class: triggerClass }, "😀"),
    content: (api) =>
      Emoji({
        ...rest,
        role: "dialog",
        tabindex: "-1",
        onSelect: (e) => {
          emit?.(e);
          if (readProp(autoClose, true)) api.setOpen(false);
        },
      }) as HTMLElement,
    open,
    onOpenChange,
    side,
    align,
    sideOffset: 6,
    toggleOnClick: true,
    ariaHaspopup: "dialog",
  });
  return popup.root;
}
