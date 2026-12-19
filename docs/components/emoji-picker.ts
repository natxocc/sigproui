import type { ComponentPage } from "../page.ts";

export const emojiPickerPage: ComponentPage = {
  id: "emoji-picker",
  title: "EmojiPicker",
  isNew: true,
  description:
    "Searchable, categorized emoji grid over a curated dataset (~680 entries). Standalone panel: place it inline, inside a Popover or a Dialog.",
  demos: [
    {
      id: "picker",
      label: "Picker → input",
      code: `const picked = signal("");

return div({ class: "flex flex-col gap-3 w-full", style: "max-width:26rem;" }, [
  Input({ value: picked, placeholder: "Picked emoji land here…" }),
  EmojiPicker({ onPick: (e) => picked(picked() + e) }),
]);`,
    },
    {
      id: "filtered",
      label: "Filtered categories",
      code: `const out = signal("");

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  EmojiPicker({
    categories: ["smileys", "symbols"],
    onPick: (e) => out(e),
  }),
  span({ style: "font-size:.8rem;color:var(--muted-foreground);" }, () => out() ? \`Last picked: \${out()}\` : "Only smileys and symbols tabs are shown."),
]);`,
    },
  ],
  props: [
    { name: "onPick", type: "(emoji: string) => void", description: "Called with the picked emoji character." },
    { name: "categories", type: 'EmojiCategory[] | (() => EmojiCategory[])', description: "Restrict to a subset of categories (smileys, people, nature, food, activity, places, objects, symbols). Default: all." },
  ],
};