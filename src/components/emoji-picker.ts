import { h, signal } from "sigpro";
import type { Child, PropValue } from "sigpro";
import { mergeClass } from "../core/cn.ts";
import { isChildArg } from "../core/args.ts";
import { t } from "../lang/index.ts";
import { emojiData, emojiCategoryOrder } from "./emoji-data.ts";
import type { EmojiCategory } from "./emoji-data.ts";

export interface EmojiPickerProps {
  /** Called with the picked emoji character. */
  onPick?: (emoji: string) => void;
  /** Restrict the picker to these categories (default: all eight). */
  categories?: PropValue<EmojiCategory[]>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const label = (c: EmojiCategory): string => c.charAt(0).toUpperCase() + c.slice(1);

/**
 * EmojiPicker — searchable, categorized emoji grid over a curated dataset.
 * Standalone panel: place it inline, inside a Popover or a Dialog as needed.
 *
 *   EmojiPicker({ onPick: (e) => appendToInput(e) })
 */
export function EmojiPicker(props: EmojiPickerProps | Child = {}, ...children: Child[]): Element {
  if (isChildArg(props)) { children.unshift(props as Child); props = {} as EmojiPickerProps; }
  const { onPick, categories, class: cls, ...rest } = props as EmojiPickerProps;

  const query = signal("");
  const activeCat = signal<string>("all");

  const allowed = (): Set<EmojiCategory> => {
    const list = typeof categories === "function" ? (categories as () => EmojiCategory[])() : categories;
    return new Set(list ?? emojiCategoryOrder);
  };

  const filtered = (): typeof emojiData => {
    const q = query().trim().toLowerCase();
    const cats = allowed();
    const cat = activeCat();
    return emojiData.filter((entry) => {
      if (!cats.has(entry.c)) return false;
      if (cat !== "all" && entry.c !== cat) return false;
      if (q && !entry.n.includes(q) && !entry.e.includes(q)) return false;
      return true;
    });
  };

  const tab = (value: string, text: string): Element => {
    const btn = h(
      "button",
      {
        type: "button",
        class: "sp-emoji-cat",
        "data-active": () => String(activeCat() === value),
        onclick: () => activeCat(value),
      },
      text,
    );
    return btn;
  };

  const searchInput = h("input", {
    type: "search",
    class: "sp-emoji-search-input",
    placeholder: t("search"),
    "aria-label": t("search"),
    oninput: (e: Event) => query((e.target as HTMLInputElement).value),
  });

  const grid = h(
    "div",
    { class: "sp-emoji-grid", role: "listbox", "aria-label": "Emoji" },
    () => {
      const items = filtered();
      if (items.length === 0) return [h("div", { class: "sp-emoji-empty" }, t("noResults"))];
      return items.map((entry) =>
        h(
          "button",
          {
            type: "button",
            class: "sp-emoji-cell",
            role: "option",
            title: entry.n || entry.e,
            "aria-label": entry.n || entry.e,
            onclick: () => onPick?.(entry.e),
          },
          entry.e,
        ),
      );
    },
  );

  return h(
    "div",
    { ...rest, class: mergeClass("sp-emoji-picker", cls) },
    [
      searchInput,
      h("div", { class: "sp-emoji-cats" }, [tab("all", "All"), ...emojiCategoryOrder.map((c) => tab(c, label(c)))]),
      grid,
    ],
  );
}