import type { ComponentPage } from "../page.ts";

export const editorPage: ComponentPage = {
  id: "editor",
  title: "Editor",
  description:
    "Rich-text surface for composing mail/chat bodies: contenteditable + toolbar (font, size, text/background color, bold/italic/underline/strike, lists, quote, code, link, image, tables with cell context menu, undo/redo, print, clear), sanitized paste (text, HTML, images) and file drag & drop. Not a ProseMirror clone — no collaboration or mentions.",
  demos: [
    {
      id: "compose",
      label: "Compose with live HTML",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Editor } from "sigproui";

const html = signal("");

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:40rem;" }, [
  Editor({
    placeholder: "Write your message… (try pasting rich text or an image)",
    onValueChange: (v) => html(v),
  }),
  div({ class: "p-3 rounded-md overflow-auto", style: "background:var(--muted);max-height:7rem;font-family:ui-monospace,monospace;font-size:.72rem;white-space:pre-wrap;word-break:break-all;" },
    () => html() || span({ style: "color:var(--muted-foreground);" }, "onValueChange output appears here"),
  ),
]);`,
    },
    {
      id: "tables",
      label: "Tables, tabs and cell context menu",
      code: `// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Editor } from "sigproui";

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:40rem;" }, [
  Editor({
    value: \`<p>Right-click a cell to add/remove rows, columns or the table. Press <b>Tab</b> to move between cells (the last cell adds a row) or insert a tab inside text.</p><table><tbody><tr><th>Name</th><th>Role</th></tr><tr><td>Ada</td><td>Engineer</td></tr><tr><td>Linus</td><td>Maintainer</td></tr></tbody></table>\`,
  }),
  span({ style: "font-size:.75rem;color:var(--muted-foreground);" },
    "Escape then Tab leaves the editor when tabbing inside should not insert whitespace."),
]);`,
    },
    {
      id: "bare",
      label: "Bare surface (toolbar: false)",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Editor } from "sigproui";

const seeded = signal("<p>This content was <b>seeded</b> via the value prop.</p>");

return div({ class: "w-full", style: "max-width:40rem;" }, [
  Editor({ toolbar: false, value: seeded, placeholder: "No toolbar — build your own controls…" }),
  span({ style: "font-size:.75rem;color:var(--muted-foreground);" },
    "value seeds the surface; external changes apply while it is unfocused. Paste and drag & drop still sanitize."),
]);`,
    },
  ],
  content: {
    type: "Child | Child[]",
    description: "Extra elements rendered after the editor surface (e.g. a status bar or custom footer); passed positionally.",
  },
  props: [
    { name: "value", type: "string | (() => string)", description: "Initial HTML (uncontrolled seed). External getter changes apply while the surface is unfocused." },
    { name: "placeholder", type: "string", description: "Shown via CSS when the surface is empty." },
    { name: "toolbar", type: "boolean | (() => boolean)", default: "true", description: "Render the formatting toolbar (font family, size, colors, text styles, lists, quote, code, link, image, tables, undo/redo, print, clear)." },
    { name: "sanitize", type: "boolean | (() => boolean)", default: "true", description: "Run pasted HTML and every emitted value through the tag/style allowlist (safe formatting styles, links, images and table cells)." },
  ],
  events: [
    { name: "onValueChange", type: "(html: string) => void", description: "Fires with sanitized HTML on every change (typing, toolbar, paste, drop)." },
    { name: "onInsertFile", type: "(file: File) => Promise<string> | string", description: "Handle dropped/pasted files: return the src to embed (upload URL or data URI). Default embeds images as base64 data URIs." },
  ],
};
