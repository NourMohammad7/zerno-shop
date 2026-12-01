export const LOCALES = ["ru", "kk", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ru";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export function resolveLocale(raw: unknown): Locale {
  return isLocale(raw) ? raw : DEFAULT_LOCALE;
}

/** Native names and short codes. Never translated. */
export const LOCALE_NAMES: Record<Locale, { name: string; code: string }> = {
  ru: { name: "Русский", code: "RU" },
  kk: { name: "Қазақша", code: "ҚАЗ" },
  en: { name: "English", code: "EN" },
};

/** Cookie that reveals the language switchers before public launch. */
export const PREVIEW_COOKIE = "zerno-preview";

export function switcherVisible(cookieValue: string | undefined): boolean {
  return cookieValue === "1";
}
