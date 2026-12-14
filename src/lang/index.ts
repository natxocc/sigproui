import { signal } from "sigpro";

/** Active locale. Read: `locale()` / write: `locale("es")`. */
export const locale = signal("en");

const translations: Record<string, Record<string, string>> = {};

/** Register/merge translation dictionaries per locale. */
export const addLang = (obj: Record<string, Record<string, string>>): void => {
  for (const l of Object.keys(obj)) {
    translations[l] ||= {};
    Object.assign(translations[l], obj[l]);
  }
};

/** Reactive translation getter. Usage: `t("key")` (sigpro calls the getter). */
export const t = (key: string): (() => string) =>
  () => translations[locale()]?.[key] ?? key;
