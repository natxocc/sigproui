import type { ComponentPage } from "../page.ts";

export const emojiPage: ComponentPage = {
  id: "emoji",
  title: "Emoji",
  isNew: true,
  description:
    "Emoji grid over a curated dataset (~680 entries) with a fixed top row of the most frequently used emojis (usage persisted in localStorage). Inline panel; use EmojiPicker for a trigger + popup.",
  demos: [
    {
      id: "panel",
      label: "Emoji panel",
      code: `const picked = signal("");

return div({ class: "flex flex-col gap-2 items-start" }, [
  Emoji({ columns: 8, rows: 4, onSelect: (e) => picked(e) }),
  p({ class: "demo-desc" }, () => picked() ? "Picked: " + picked() : "Pick an emoji."),
]);`,
    },
    {
      id: "grid-size",
      label: "Columns and rows",
      code: `return Emoji({ columns: 10, rows: 3 });`,
    },
  ],
  props: [
    { name: "onSelect", type: "(emoji: string) => void", description: "Called with the picked emoji character." },
    { name: "onPick", type: "(emoji: string) => void", description: "Deprecated alias of onSelect." },
    { name: "columns", type: "number | (() => number)", description: "Visible grid columns. Default: as many as fit the container." },
    { name: "rows", type: "number | (() => number)", description: "Visible grid rows; the rest scrolls. Default: 13rem worth of rows." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the grid." },
  ],
  events: [
    { name: "onSelect", type: "(emoji: string) => void", description: "Called when an emoji is picked." },
  ],
};
