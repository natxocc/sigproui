import { describe, expect, test } from "bun:test";
import { parseMarkdown, safeMarkdownHref } from "../src/core/markdown.ts";

describe("parseMarkdown", () => {
  test("parses paragraphs and inline formatting", () => {
    expect(parseMarkdown("Hello **bold** and *italic* and ~~gone~~ and `code`")).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "Hello " },
          {
            type: "bold",
            children: [{ type: "text", value: "bold" }],
          },
          { type: "text", value: " and " },
          {
            type: "italic",
            children: [{ type: "text", value: "italic" }],
          },
          { type: "text", value: " and " },
          {
            type: "strike",
            children: [{ type: "text", value: "gone" }],
          },
          { type: "text", value: " and " },
          { type: "code", value: "code" },
        ],
      },
    ]);
  });

  test("keeps underscores inside words literal", () => {
    expect(parseMarkdown("snake_case_name")).toEqual([
      { type: "paragraph", children: [{ type: "text", value: "snake_case_name" }] },
    ]);
  });

  test("parses links and rejects unsafe protocols", () => {
    expect(parseMarkdown("See [docs](https://example.com/a)")).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "See " },
          {
            type: "link",
            href: "https://example.com/a",
            children: [{ type: "text", value: "docs" }],
          },
        ],
      },
    ]);
    expect(parseMarkdown("[bad](javascript:alert(1))")).toEqual([
      {
        type: "paragraph",
        children: [{ type: "text", value: "[bad](javascript:alert(1))" }],
      },
    ]);
  });

  test("parses headings, quotes, lists, rules and code blocks", () => {
    const blocks = parseMarkdown(
      "# Title\n\n> quoted **line**\n\n- one\n- two\n\n1. first\n2. second\n\n---\n\n```ts\nconst x = 1;\n```",
    );
    expect(blocks).toEqual([
      { type: "heading", level: 1, children: [{ type: "text", value: "Title" }] },
      {
        type: "quote",
        children: [
          { type: "text", value: "quoted " },
          { type: "bold", children: [{ type: "text", value: "line" }] },
        ],
      },
      {
        type: "list",
        ordered: false,
        items: [
          [{ type: "text", value: "one" }],
          [{ type: "text", value: "two" }],
        ],
      },
      {
        type: "list",
        ordered: true,
        items: [
          [{ type: "text", value: "first" }],
          [{ type: "text", value: "second" }],
        ],
      },
      { type: "hr" },
      { type: "code", language: "ts", value: "const x = 1;" },
    ]);
  });

  test("inserts line breaks and escapes raw HTML as text", () => {
    const blocks = parseMarkdown("line 1\nline 2\n\n<script>alert(1)</script>");
    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", value: "line 1" },
          { type: "break" },
          { type: "text", value: "line 2" },
        ],
      },
      {
        type: "paragraph",
        children: [{ type: "text", value: "<script>alert(1)</script>" }],
      },
    ]);
  });

  test("supports backslash escapes", () => {
    expect(parseMarkdown("\\*not italic\\*")).toEqual([
      { type: "paragraph", children: [{ type: "text", value: "*not italic*" }] },
    ]);
  });
});

describe("safeMarkdownHref", () => {
  test("allows web, mail, tel and relative links", () => {
    expect(safeMarkdownHref("https://example.com")).toBe("https://example.com");
    expect(safeMarkdownHref("mailto:ana@example.com")).toBe("mailto:ana@example.com");
    expect(safeMarkdownHref("tel:+34123456789")).toBe("tel:+34123456789");
    expect(safeMarkdownHref("/docs/message")).toBe("/docs/message");
    expect(safeMarkdownHref("#section")).toBe("#section");
  });

  test("rejects dangerous or malformed protocols", () => {
    expect(safeMarkdownHref("javascript:alert(1)")).toBeNull();
    expect(safeMarkdownHref("data:text/html,<h1>x</h1>")).toBeNull();
    expect(safeMarkdownHref("https://example.com/a b")).toBeNull();
    expect(safeMarkdownHref("")).toBeNull();
  });
});
