import type { ComponentPage } from "../page.ts";

export const markdownPage: ComponentPage = {
  id: "markdown",
  title: "Markdown",
  description:
    "Renders a small, safe Markdown subset as DOM nodes: headings, paragraphs, bold, italic, strikethrough, inline and fenced code, blockquotes, lists, horizontal rules and links. Raw HTML is shown as text, never interpreted, and unsafe link protocols are dropped. Message uses it when format is \"markdown\".",
  demos: [
    {
      id: "basic",
      label: "Basic formatting",
      code: `// import { Markdown } from "sigproui";

return Markdown({
  content: "**Bold**, *italic*, ~~strike~~, \`inline code\` and a [link](https://example.com).\\n\\n- First item\\n- Second item\\n\\n> A quoted line",
  style: "max-width:32rem;",
});`,
    },
    {
      id: "blocks",
      label: "Blocks & code",
      code: `// import { Markdown } from "sigproui";

return Markdown({
  content: "### Release notes\\n\\nShipped the new **banner** component.\\n\\n\`\`\`ts\\nCard({ title: \\"Release notes\\" }, \\"Update the package\\")\\n\`\`\`\\n\\n1. Update the package\\n2. Rebuild the docs\\n\\n---\\n\\nRaw HTML like <script>alert(1)</script> is shown as text.",
  style: "max-width:32rem;",
});`,
    },
    {
      id: "reactive",
      label: "Reactive content",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { Button, Markdown } from "sigproui";

const source = signal("Hello **world**");
return div({ class: "flex flex-col gap-2 w-full", style: "max-width:32rem;" }, [
  Markdown({ content: source }),
  Button({ size: "sm", onclick: () => source("Updated *content* with \`code\`") }, "Change"),
]);`,
    },
  ],
  props: [
    { name: "content", type: "string | (() => string)", description: "Markdown source. Reactive getters re-render when they change." },
  ],
};
