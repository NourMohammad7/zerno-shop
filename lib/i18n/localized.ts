import type { Locale } from "./locales";

type Field = "name" | "subtitle" | "description";

/**
 * Текст каталога на языке покупателя (AD-5). Если перевода нет (null или
 * пусто после trim), возвращает русский текст и lang: "ru" — вызывающий ставит
 * lang на элемент, только когда он отличается от языка страницы.
 * Единственное место, где решается подмена на русский.
 */
export function localized<R extends Partial<Record<string, unknown>>>(
  row: R,
  field: Field,
  locale: Locale | string,
): { text: string; lang: Locale } {
  const ru = String(row[field] ?? "");
  if (locale === "kk" || locale === "en") {
    const value = row[`${field}_${locale}`];
    if (typeof value === "string" && value.trim()) return { text: value, lang: locale };
  }
  return { text: ru, lang: "ru" };
}

/** lang для элемента: только если язык текста не совпадает с языком страницы. */
export function langAttr(textLang: Locale, pageLocale: string): Locale | undefined {
  return textLang === pageLocale ? undefined : textLang;
}
