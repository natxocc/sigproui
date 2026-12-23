import { effect, h } from "ignajs";
import type { PropValue } from "ignajs";
import { readProp } from "../core/props.ts";
import { mergeClass } from "../core/cn.ts";
import { onCleanup } from "../primitives/dom.ts";
import { sanitizeHtml } from "./editor.ts";
import { t } from "../lang/index.ts";

export interface HtmlContentProps {
  /** Untrusted HTML (email body, ticket message, preview). Sanitized before rendering. */
  html: PropValue<string>;
  /** Allow remote `http(s)` images. Default false; local/data and `cid:` images always render. */
  allowRemoteImages?: PropValue<boolean>;
  /** Resolve inline `cid:` image sources to displayable URLs before sanitizing. */
  resolveImage?: (src: string) => string | null | undefined;
  /** Intercept link clicks. Return `true` (or `preventDefault()`) to handle it yourself. */
  onLinkClick?: (href: string, event: MouseEvent) => boolean | void;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const isRemote = (src: string): boolean => /^https?:/i.test(src.trim());

const resolveCidImages = (
  html: string,
  resolveImage?: (src: string) => string | null | undefined,
): string => {
  if (!resolveImage) return html;
  return html.replace(
    /(\bsrc\s*=\s*)(["'])cid:([^"']+)\2/gi,
    (match, prefix: string, quote: string, cid: string) => {
      const resolved = resolveImage(`cid:${cid}`) ?? resolveImage(cid);
      if (!resolved) return match;
      const safe = resolved.replace(/"/g, "&quot;");
      return `${prefix}${quote}${safe}${quote}`;
    },
  );
};

/**
 * HtmlContent — read-only, sanitized HTML renderer for untrusted content
 * (email bodies, chat messages, previews). Remote images are blocked
 * unless `allowRemoteImages` is true; `cid:` sources can be resolved to blob
 * URLs. Links open in a new tab and can be intercepted with `onLinkClick`.
 */
export function HtmlContent(props: HtmlContentProps): Element {
  const {
    html,
    allowRemoteImages = false,
    resolveImage,
    onLinkClick,
    class: cls,
    ...rest
  } = props;

  const root = h("div", {
    ...rest,
    class: mergeClass("ig-html-content", cls),
    role: "document",
    onclick: (e: MouseEvent) => {
      const target = e.target as Element | null;
      const anchor = target?.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href || href === "#") {
        e.preventDefault();
        return;
      }
      const handled = onLinkClick?.(href, e);
      if (handled === true || e.defaultPrevented) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      window.open(href, "_blank", "noopener,noreferrer");
    },
  }) as HTMLElement;

  const stop = effect(() => {
    const source = resolveCidImages(readProp(html) ?? "", resolveImage);
    const allowRemote = Boolean(readProp(allowRemoteImages, false));
    root.innerHTML = sanitizeHtml(source);
    root.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((anchor) => {
      anchor.setAttribute("rel", "noopener noreferrer");
    });
    if (!allowRemote) {
      root.querySelectorAll<HTMLImageElement>("img[src]").forEach((img) => {
        const src = img.getAttribute("src") ?? "";
        if (!isRemote(src)) return;
        img.setAttribute("data-blocked-src", src);
        img.setAttribute("data-blocked", "true");
        img.setAttribute("title", t("ig.remoteImageBlocked")());
        img.removeAttribute("src");
      });
    }
  });

  onCleanup(root, stop);
  return root;
}
