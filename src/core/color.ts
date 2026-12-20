/** Default seed color shared by Color/ColorPicker. */
export const DEFAULT_COLOR = "#7C3AED";

/** Normalizes any #rgb / #rrggbb string to uppercase #RRGGBB, or null when invalid. */
export const normalizeHex = (v: string): string | null => {
  let s = v.trim();
  if (!s) return null;
  if (s[0] !== "#") s = "#" + s;
  if (/^#[0-9a-fA-F]{3}$/.test(s)) { const r=s[1]!,g=s[2]!,b=s[3]!; return ("#"+r+r+g+g+b+b).toUpperCase(); }
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  return null;
};