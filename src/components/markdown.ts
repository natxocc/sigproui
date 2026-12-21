import { h } from "@natxocc/sigpro";
import type { Child, PropValue } from "@natxocc/sigpro";
import { mergeClass } from "../core/cn.ts";
import { readProp } from "../core/props.ts";
import { parseMarkdown } from "../core/markdown.ts";
import type { MarkdownBlock, MarkdownInline } from "../core/markdown.ts";

export interface MarkdownProps {
  /** Markdown source. Reactive getters re-render when they change. */
  content?: PropValue<string>;
  class?: PropValue<string>;
  [key: string]: unknown;
}

const renderInline = (nodes: MarkdownInline[]): Child[] =>
  nodes.map((node): Child => {
    switch (node.type) {
      case "text":
        return node.value;
      case "break":
        return h("br");
      case "code":
        return h("code", node.value);
      case "bold":
        return h("strong", {}, renderInline(node.children));
      case "italic":
        return h("em", {}, renderInline(node.children));
      case "strike":
        return h("del", {}, renderInline(node.children));
      case "link":
        return h(
          "a",
          { href: node.href, target: "_blank", rel: "noopener noreferrer" },
          renderInline(node.children),
        );
    }
  });

const renderBlock = (block: MarkdownBlock): Child => {
  switch (block.type) {
    case "paragraph":
      return h("p", {}, renderInline(block.children));
    case "heading":
      return h(`h${block.level}`, {}, renderInline(block.children));
    case "code":
      return h("pre", {}, [
        h(
          "code",
          block.language ? { class: `language-${block.language}` } : {},
          block.value,
        ),
      ]);
    case "quote":
      return h("blockquote", {}, renderInline(block.children));
    case "list": {
      const tag = block.ordered ? "ol" : "ul";
      return h(
        tag,
        {},
        block.items.map((item) => h("li", {}, renderInline(item))),
      );
    }
    case "hr":
      return h("hr");
  }
};

/**
 * Markdown — renders a safe Markdown subset as DOM nodes (headings, bold,
 * italic, strikethrough, inline/block code, quotes, lists, links and rules).
 * Raw HTML is shown as text, never interpreted.
 *
 *   Markdown({ content: "**Ready** — see [the log](https://example.com/log)" })
 */
export function Markdown(props: MarkdownProps = {}): Element {
  const { content = "", class: cls, ...rest } = props;
  return h(
    "div",
    { ...rest, class: mergeClass("sp-markdown", cls) },
    () => {
      const source = readProp(content, "");
      return parseMarkdown(typeof source === "string" ? source : String(source ?? "")).map(renderBlock);
    },
  );
}
