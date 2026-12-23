import type { ComponentPage } from "../page.ts";

export const htmlContentPage: ComponentPage = {
  id: "html-content",
  title: "HtmlContent",
  description:
    "Sanitized, read-only HTML renderer for untrusted content (email bodies, ticket messages, previews). Blocks remote images until allowed and resolves inline `cid:` image sources.",
  demos: [
    {
      id: "email",
      label: "Email body with remote images",
      code: `// import { signal } from "sigpro";
// import { exposeTags } from "sigpro/tags"; // call exposeTags() once
// import { HtmlContent, Switch } from "sigproui";

const allow = signal(false);
const html = \`<div style="font-family:system-ui;line-height:1.5">
  <h3>Hola equipo</h3>
  <p>Adjuntamos el <a href="https://example.com/reporte">reporte semanal</a>.</p>
  <img src="https://example.com/banner.png" alt="Remote banner">
  <img src="cid:logo" alt="Inline logo">
</div>\`;

return div({ class: "flex flex-col gap-2 w-full", style: "max-width:34rem;" }, [
  div({ class: "flex items-center gap-2" }, [
    Switch({ checked: allow, onCheckedChange: (v) => allow(v), "aria-label": "Allow remote images" }),
    span({ style: "font-size:.8rem;" }, () => allow() ? "Remote images allowed" : "Remote images blocked"),
  ]),
  HtmlContent({ html, allowRemoteImages: allow }),
]);`,
    },
  ],
  props: [
    { name: "html", type: "string | (() => string)", description: "Untrusted HTML. Sanitized (scripts, event handlers, styles and unsafe URLs removed) before rendering." },
    { name: "allowRemoteImages", type: "boolean | (() => boolean)", default: "false", description: "Allow remote `http(s)` images. Local, data and cid-resolved images always render." },
    { name: "resolveImage", type: "(src: string) => string | null | undefined", description: "Resolve inline `cid:` sources to displayable URLs (e.g. blobs) before sanitizing." },
    { name: "onLinkClick", type: "(href: string, event: MouseEvent) => boolean | void", description: "Intercept anchor clicks. Return `true` or call `preventDefault()` to handle the link yourself; otherwise it opens in a new tab." },
    { name: "class", type: "string", description: "Extra classes on the root `.sp-html-content`." },
  ],
};
