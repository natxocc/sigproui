/**
 * Small, dependency-free Markdown subset used by `Markdown` (and therefore by
 * `Message` / `Chat` when `format: "markdown"`).
 *
 * Supports headings, paragraphs, line breaks, bold, italic, strikethrough,
 * inline code, fenced code blocks, blockquotes, lists, horizontal rules and
 * links. Raw HTML is never interpreted: text is emitted as plain AST nodes and
 * rendered with text nodes / `h()`, so there is nothing to sanitize.
 */

export type MarkdownInline =
  | { type: "text"; value: string }
  | { type: "break" }
  | { type: "code"; value: string }
  | { type: "bold"; children: MarkdownInline[] }
  | { type: "italic"; children: MarkdownInline[] }
  | { type: "strike"; children: MarkdownInline[] }
  | { type: "link"; href: string; children: MarkdownInline[] };

export type MarkdownBlock =
  | { type: "paragraph"; children: MarkdownInline[] }
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: MarkdownInline[] }
  | { type: "code"; language?: string; value: string }
  | { type: "quote"; children: MarkdownInline[] }
  | { type: "list"; ordered: boolean; items: MarkdownInline[][] }
  | { type: "hr" };

const ESCAPABLE = /[\\`*_{}\[\]()#+\-.!~>|]/;
const ALNUM = /[A-Za-z0-9]/;

/** Allows http(s)/mailto/tel plus relative links; rejects javascript:, data:, etc. */
export function safeMarkdownHref(raw: string): string | null {
  const href = raw.trim().replace(/^<|>$/g, "");
  if (!href || /[\u0000-\u001f\s]/.test(href)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    return /^(https?:|mailto:|tel:)/i.test(href) ? href : null;
  }
  return href;
}

const pushText = (out: MarkdownInline[], value: string): void => {
  if (!value) return;
  const last = out[out.length - 1];
  if (last?.type === "text") last.value += value;
  else out.push({ type: "text", value });
};

const findDoubleMarker = (text: string, marker: string, from: number): number => {
  let at = from;
  while (at <= text.length - marker.length) {
    const idx = text.indexOf(marker, at);
    if (idx === -1) return -1;
    if (idx > 0 && text[idx - 1] === "\\") {
      at = idx + marker.length;
      continue;
    }
    if (marker === "__") {
      if (ALNUM.test(text[idx - 1] ?? "") || ALNUM.test(text[idx + 2] ?? "")) {
        at = idx + 2;
        continue;
      }
    }
    if (idx === from) {
      at = idx + marker.length;
      continue;
    }
    return idx;
  }
  return -1;
};

const findItalicClose = (text: string, marker: string, from: number): number => {
  for (let j = from; j < text.length; j++) {
    if (text[j] === "\\") {
      j++;
      continue;
    }
    if (text[j] !== marker) continue;
    if (text[j + 1] === marker) {
      j++;
      continue;
    }
    if (text[j - 1] === marker) continue;
    if (text[j - 1] === " " || text[j - 1] === "\n") continue;
    if (marker === "_" && ALNUM.test(text[j + 1] ?? "")) continue;
    return j;
  }
  return -1;
};

const parseInline = (text: string, depth = 0): MarkdownInline[] => {
  const out: MarkdownInline[] = [];
  let plain = "";
  const flush = (): void => {
    pushText(out, plain);
    plain = "";
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;

    if (ch === "\\" && i + 1 < text.length && ESCAPABLE.test(text[i + 1]!)) {
      plain += text[i + 1];
      i += 2;
      continue;
    }

    if (ch === "\n") {
      flush();
      out.push({ type: "break" });
      i++;
      continue;
    }

    if (ch === "`") {
      let run = 1;
      while (text[i + run] === "`") run++;
      const marker = "`".repeat(run);
      const end = text.indexOf(marker, i + run);
      if (end !== -1) {
        flush();
        let value = text.slice(i + run, end);
        if (value.length > 1 && value.startsWith(" ") && value.endsWith(" ") && value.trim() !== "") {
          value = value.slice(1, -1);
        }
        out.push({ type: "code", value });
        i = end + run;
        continue;
      }
    }

    if (ch === "[" && depth < 8) {
      const closeLabel = text.indexOf("](", i + 1);
      if (closeLabel !== -1) {
        const closeHref = text.indexOf(")", closeLabel + 2);
        if (closeHref !== -1) {
          const href = safeMarkdownHref(text.slice(closeLabel + 2, closeHref));
          if (href) {
            flush();
            out.push({
              type: "link",
              href,
              children: parseInline(text.slice(i + 1, closeLabel), depth + 1),
            });
            i = closeHref + 1;
            continue;
          }
        }
      }
    }

    if ((ch === "*" || ch === "_") && depth < 8) {
      const double = text[i + 1] === ch;
      if (double) {
        if (ch !== "_" || !ALNUM.test(text[i - 1] ?? "")) {
          const end = findDoubleMarker(text, ch + ch, i + 2);
          if (end !== -1) {
            flush();
            out.push({
              type: "bold",
              children: parseInline(text.slice(i + 2, end), depth + 1),
            });
            i = end + 2;
            continue;
          }
        }
      } else {
        const prev = text[i - 1] ?? "";
        const next = text[i + 1] ?? "";
        const canOpen =
          next !== "" &&
          next !== " " &&
          next !== "\n" &&
          (ch !== "_" || !ALNUM.test(prev));
        if (canOpen) {
          const end = findItalicClose(text, ch, i + 1);
          if (end !== -1) {
            flush();
            out.push({
              type: "italic",
              children: parseInline(text.slice(i + 1, end), depth + 1),
            });
            i = end + 1;
            continue;
          }
        }
      }
    }

    if (ch === "~" && text[i + 1] === "~" && depth < 8) {
      const end = findDoubleMarker(text, "~~", i + 2);
      if (end !== -1) {
        flush();
        out.push({
          type: "strike",
          children: parseInline(text.slice(i + 2, end), depth + 1),
        });
        i = end + 2;
        continue;
      }
    }

    plain += ch;
    i++;
  }

  flush();
  return out;
};

const HR = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const FENCE = /^\s{0,3}```([^\s`]*)\s*$/;
const FENCE_CLOSE = /^\s{0,3}```\s*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const LIST_ITEM = /^\s{0,3}([-*+]|\d+[.)])\s+(.*)$/;

const isBlockStart = (line: string): boolean =>
  FENCE.test(line) ||
  HEADING.test(line) ||
  HR.test(line) ||
  QUOTE.test(line) ||
  LIST_ITEM.test(line);

export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(FENCE);
    if (fence) {
      i++;
      const buf: string[] = [];
      while (i < lines.length && !FENCE_CLOSE.test(lines[i]!)) {
        buf.push(lines[i]!);
        i++;
      }
      if (i < lines.length) i++;
      const language = fence[1] || undefined;
      blocks.push(
        language
          ? { type: "code", language, value: buf.join("\n") }
          : { type: "code", value: buf.join("\n") },
      );
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1]!.length as 1 | 2 | 3 | 4 | 5 | 6,
        children: parseInline(heading[2]!),
      });
      i++;
      continue;
    }

    if (HR.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    if (QUOTE.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i]!)) {
        buf.push(lines[i]!.replace(QUOTE, "$1"));
        i++;
      }
      blocks.push({ type: "quote", children: parseInline(buf.join("\n")) });
      continue;
    }

    const list = line.match(LIST_ITEM);
    if (list) {
      const ordered = /\d/.test(list[1]!);
      const items: MarkdownInline[][] = [];
      while (i < lines.length) {
        const match = lines[i]!.match(LIST_ITEM);
        if (!match || /\d/.test(match[1]!) !== ordered) break;
        items.push(parseInline(match[2]!));
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const buf: string[] = [line.trim()];
    i++;
    while (i < lines.length) {
      const next = lines[i]!;
      if (!next.trim() || isBlockStart(next)) break;
      buf.push(next.trim());
      i++;
    }
    blocks.push({ type: "paragraph", children: parseInline(buf.join("\n")) });
  }

  return blocks;
}
