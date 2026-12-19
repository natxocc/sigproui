import type { ComponentPage } from "../page.ts";

export const emojiPickerPage: ComponentPage = {
  id: "emoji-picker",
  title: "EmojiPicker",
  isNew: true,
  description:
    "Plain emoji grid over a curated dataset (~680 entries) with a fixed top row of the most frequently used emojis (usage persisted per browser in localStorage). Standalone panel: place it inline, inside a Popover or a Dialog.",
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
  ],
  props: [
    { name: "onPick", type: "(emoji: string) => void", description: "Called with the picked emoji character." },
  ],
};