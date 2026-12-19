import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { emojiData } from "./emoji-data.ts";

export interface EmojiPickerProps {
  /** Called with the picked emoji character. */
  onPick?: (emoji: string) => void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const STORE_KEY = "sigproui:emoji-frequent";
const FREQUENT_MAX = 24;

/** Seeds the frequent row until usage history takes over. */
const DEFAULT_FREQUENT = ["😀","😂","🥰","😍","😊","😉","🙏","👍","💪","❤️","🔥","✨","🎉","⭐","💯","✅","❌","❓","😢","😮","🎂","🌈","☀️","🍕"];

function loadCounts(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}"); } catch { return {}; }
}

/**
 * EmojiPicker — plain emoji grid over a curated dataset, with a fixed top row
 * of the most frequently used emojis (usage persisted in localStorage).
 * Standalone panel: place it inline, inside a Popover or a Dialog as needed.
 *
 *   EmojiPicker({ onPick: (e) => appendToInput(e) })
 */
export function EmojiPicker(props: EmojiPickerProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as EmojiPickerProps; }
  const { onPick, class: cls, ...rest } = props as EmojiPickerProps;

  const counts = signal(loadCounts());

  const pick = (e: string): void => {
    const next = { ...counts(), [e]: (counts()[e] ?? 0) + 1 };
    counts(next);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch {}
    onPick?.(e);
  };

  // Top FREQUENT_MAX by usage, padded with defaults so the row is never empty.
  const frequentRow = (): Element[] => {
    const top = Object.entries(counts()).sort((a, b) => b[1] - a[1]).map(([e]) => e);
    for (const d of DEFAULT_FREQUENT) if (top.length < FREQUENT_MAX && !top.includes(d)) top.push(d);
    return top.slice(0, FREQUENT_MAX).map((e) => h("button", { type: "button", class: "sp-emoji-cell", onclick: () => pick(e) }, e));
  };

  const grid = h(
    "div",
    { class: "sp-emoji-grid", role: "listbox" },
    emojiData.map((entry) => h("button", { type: "button", class: "sp-emoji-cell", role: "option", onclick: () => pick(entry.e) }, entry.e)),
  );

  return h(
    "div",
    { ...rest, class: mergeClass("sp-emoji-picker", cls) },
    [h("div", { class: "sp-emoji-frequent" }, frequentRow), grid],
  );
}