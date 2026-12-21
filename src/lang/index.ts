import { signal } from "@natxocc/sigpro";
import { ca, en, es } from "./defaults.ts";

/** Active locale. Read: `locale()` / write: `locale("es")`. */
export const locale = signal("en");

const translations: Record<string, Record<string, string>> = {};

/** Register/merge translation dictionaries per locale. */
export const addLang = (obj: Record<string, Record<string, string>>): void => {
  for (const l of Object.keys(obj)) {
    translations[l] ||= {};
    Object.assign(translations[l]!, obj[l]!);
  }
};

/** Reactive translation getter. Supports {name} interpolation via vars. */
export const t = (key: string, vars?: Record<string, string | number>): (() => string) =>
  () => {
    const raw = translations[locale()]?.[key] ?? translations["en"]?.[key] ?? key;
    if (!vars) return raw;

    let out = "";
    for (let i = 0; i < raw.length; i++) {
      if (raw.charCodeAt(i) === 123 /* { */) {
        const end = raw.indexOf("}", i + 1);
        if (end > i + 1) {
          const name = raw.slice(i + 1, end);
          if (Object.hasOwn(vars, name)) {
            out += String(vars[name]);
            i = end;
            continue;
          }
        }
      }
      out += raw[i]!;
    }
    return out;
  };

// Auto-register the built-in dictionaries (en/es/ca) so every entry point
// that touches i18n has them — importing "sigproui/lang" alone is enough.
addLang({ en, es, ca });
