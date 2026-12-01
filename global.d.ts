import type { Locale } from "@/lib/i18n/locales";
import type ru from "@/messages/ru.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof ru;
  }
}
