import { h } from "@natxocc/sigpro";
import { fold } from "../core/text.ts";

export interface HighlightPart {
  text: string;
  match: boolean;
}

/**
 * Splits `text` into matched / unmatched parts for a search `query`.
 *
 * Matching uses `fold()` (case- and accent-insensitive), while the returned
 * slices always come from the original text. Because folding can change
 * string lengths (accents, ligatures, some code points), we fold code point
 * by code point and keep a map from folded positions back to original ranges.
 */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = fold(query.trim());
  if (!text || !q) return text ? [{ text, match: false }] : [];

  let folded = "";
  const map: { start: number; end: number }[] = [];
  let offset = 0;
  for (const ch of text) {
    const piece = fold(ch);
    const range = { start: offset, end: offset + ch.length };
    folded += piece;
    for (let i = 0; i < piece.length; i++) map.push(range);
    offset = range.end;
  }

  const parts: HighlightPart[] = [];
  let cursor = 0;
  let from = 0;
  while (from <= folded.length - q.length) {
    const idx = folded.indexOf(q, from);
    if (idx === -1) break;
    const endIdx = idx + q.length - 1;
    const origStart = map[idx]!.start;
    const origEnd = map[endIdx]!.end;
    if (origStart >= cursor) {
      if (origStart > cursor) {
        parts.push({ text: text.slice(cursor, origStart), match: false });
      }
      parts.push({ text: text.slice(origStart, origEnd), match: true });
      cursor = origEnd;
    }
    from = idx + q.length;
  }

  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), match: false });
  }
  return parts.length > 0 ? parts : [{ text, match: false }];
}

/**
 * Renders `text` with its query matches wrapped in `<mark class="…">`.
 * Returns the original string when there is nothing to highlight.
 */
export function highlightText(
  text: string,
  query: string,
  className = "sp-highlight",
): Element | string | (string | Element)[] {
  const parts = highlightParts(text, query);
  if (!parts.some((part) => part.match)) return text;
  return parts.map((part) =>
    part.match ? h("mark", { class: className }, part.text) : part.text,
  );
}
