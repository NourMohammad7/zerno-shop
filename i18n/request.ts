import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/locales";
import ru from "@/messages/ru.json";

type Tree = { [key: string]: string | Tree };

function deepMerge(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const prev = out[key];
    out[key] =
      typeof value === "object" && value !== null && typeof prev === "object" && prev !== null
        ? deepMerge(prev, value)
        : value;
  }
  return out;
}

export default getRequestConfig(async () => {
  const raw = (await cookies()).get("NEXT_LOCALE")?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;

  const messages =
    locale === DEFAULT_LOCALE
      ? ru
      : (deepMerge(ru, (await import(`../messages/${locale}.json`)).default) as typeof ru);

  return { locale, messages };
});
