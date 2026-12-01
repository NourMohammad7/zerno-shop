import type { Metadata } from "next";
import { Manrope, Noto_Serif_Display, Onest, Playfair_Display } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "cyrillic"],
});

// Казахский (AD-12): в Manrope и Playfair Display нет ә ғ қ ң ұ. Эти шрифты
// включаются только для lang="kk" и не предзагружаются, так что RU/EN страницы
// их не скачивают.
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "600", "700"],
  preload: false,
});

const notoSerifDisplay = Noto_Serif_Display({
  variable: "--font-noto-serif-display",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "600", "700"],
  preload: false,
});

// Заголовок вкладки и описание — на языке покупателя (AD-13).
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: t("title"), template: "%s — Зерно" },
    description: t("description"),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={await getLocale()} className={`${manrope.variable} ${playfair.variable} ${onest.variable} ${notoSerifDisplay.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
