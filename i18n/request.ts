import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, resolveLocale } from "@/lib/i18n/locales";
import { mergeMessages } from "@/lib/i18n/messages";
import ru from "@/messages/ru.json";

export default getRequestConfig(async () => {
  const locale = resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);

  const messages =
    locale === DEFAULT_LOCALE
      ? ru
      : mergeMessages(ru, (await import(`../messages/${locale}.json`)).default);

  return { locale, messages };
});
