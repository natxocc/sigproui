import type { ComponentPage } from "../page.ts";

export const emojiPickerPage: ComponentPage = {
  id: "emoji-picker",
  title: "EmojiPicker",
  description:
    "Trigger + popup around the Emoji panel. Closes after picking by default (autoClose); set autoClose: false to pick several, then dismiss with an outside click or Escape.",
  demos: [
    {
      id: "picker",
      label: "EmojiPicker",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { EmojiPicker } from "ignaui";

const picked = signal("");

return div({ class: "flex flex-col gap-2 items-start" }, [
  EmojiPicker({ onSelect: (e) => picked(e) }),
  p({ class: "demo-desc" }, () => picked() ? "Picked: " + picked() : "Open the 😀 button."),
]);`,
    },
    {
      id: "multi",
      label: "Pick several (autoClose: false)",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { EmojiPicker, Input, Join } from "ignaui";

const text = signal("");

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:26rem;" }, [
  Join(
    Input({
      value: () => text(),
      oninput: (e) => text(e.target.value),
      placeholder: "Type or pick emojis…",
    }),
    EmojiPicker({ autoClose: false, onSelect: (e) => text(text() + e) }),
  ),
]);`,
    },
    {
      id: "custom-trigger",
      label: "Custom trigger",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { Button, EmojiPicker } from "ignaui";

const picked = signal("");

return div({ class: "flex flex-col gap-2 items-start" }, [
  EmojiPicker({
    trigger: Button({ variant: "secondary" }, "Add emoji"),
    onSelect: (e) => picked(e),
  }),
  p({ class: "demo-desc" }, () => picked() ? "Picked: " + picked() : "Click the button."),
]);`,
    },
    {
      id: "field",
      label: "In a Field",
      code: `// import { signal } from "ignajs";
// import { exposeTags } from "ignajs/tags"; // call exposeTags() once
// import { EmojiPicker, Field, Input, Join } from "ignaui";

const text = signal("");

return Field(
  { label: "Message", description: "Input with an emoji picker." },
  Join(
    Input({ value: () => text(), oninput: (e) => text(e.target.value) }),
    EmojiPicker({ autoClose: false, onSelect: (e) => text(text() + e) }),
  ),
);`,
    },
  ],
  props: [
    { name: "onSelect", type: "(emoji: string) => void", description: "Called with the picked emoji character." },
    { name: "onPick", type: "(emoji: string) => void", description: "Deprecated alias of onSelect." },
    { name: "trigger", type: "Element", description: "Anchor element (usually a Button or an Input). Default: an icon button with 😀. Aria attributes (aria-haspopup/aria-expanded) and keyboard opening are wired automatically." },
    { name: "triggerClass", type: "string | (() => string)", description: "Extra classes on the default 😀 trigger button; ignored when trigger is passed." },
    { name: "class", type: "string | (() => string)", description: "Extra classes on the Emoji panel (not the trigger; use triggerClass for the default button)." },
    { name: "autoClose", type: "boolean | (() => boolean)", default: "true", description: "Close the popup after picking one emoji. Set false to pick several; it then closes on outside click or Escape." },
    { name: "open", type: "boolean | (() => boolean)", description: "Controlled open state." },
    { name: "columns", type: "number | (() => number)", description: "Forwarded to the Emoji panel: visible grid columns." },
    { name: "rows", type: "number | (() => number)", description: "Forwarded to the Emoji panel: visible grid rows; the rest scrolls." },
    { name: "side", type: '"top" | "bottom" | "left" | "right"', default: '"bottom"', description: "Popup placement." },
    { name: "align", type: '"start" | "center" | "end"', default: '"start"', description: "Popup alignment." },
  ],
  events: [
    { name: "onSelect", type: "(emoji: string) => void", description: "Called when an emoji is picked." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the popup opens or closes." },
  ],
};
