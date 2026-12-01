import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { NavCategory } from "@/lib/navigation";
import { SITE } from "@/lib/site";
import { AdminLink } from "./AdminLink";
import { LanguageSwitcher } from "./LanguageSwitcher";

const link =
  "flex min-h-11 items-center text-sm text-paper/80 underline-offset-4 transition hover:text-paper hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a87c] md:min-h-8";
const heading = "text-xs font-bold tracking-[0.14em] text-paper/60 uppercase";

/**
 * Футер витрины (этап 8): бренд, «Магазин» (тот же список, что в шапке),
 * «Покупателям» (только существующие страницы), «Контакты» (только город
 * и часы работы) и нижняя строка с переключателем языка.
 * Почты, телефона и соцсетей нет — ни ссылок, ни заглушек (AD-14).
 */
export async function Footer({ categories, showSwitcher }: { categories: NavCategory[]; showSwitcher: boolean }) {
  const t = await getTranslations("footer");
  const tc = await getTranslations("common");
  const tl = await getTranslations("language");

  const shop = (
    <nav aria-label={t("shop")}>
      <h2 className={heading}>{t("shop")}</h2>
      <ul className="mt-3">
        <li>
          <Link href="/catalog" className={link}>{tc("allCatalog")}</Link>
        </li>
        {categories.map((category) => (
          <li key={category.slug}>
            <Link href={category.href} lang={category.lang} className={link}>{category.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  const customers = (
    <nav aria-label={t("forCustomers")}>
      <h2 className={heading}>{t("forCustomers")}</h2>
      <ul className="mt-3">
        <li>
          <Link href="/account" className={link}>{tc("myOrders")}</Link>
        </li>
      </ul>
    </nav>
  );

  const contacts = (
    <div>
      <h2 className={heading}>{t("contacts")}</h2>
      <address className="mt-3 space-y-2 text-sm text-paper/80 not-italic md:mt-4">
        <p>{t(`city.${SITE.city}`)}</p>
        <p className="tabular-nums">
          {t("hours", { days: t(`days.${SITE.hours.days}`), open: SITE.hours.open, close: SITE.hours.close })}
        </p>
      </address>
    </div>
  );

  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-8">
        <div className="grid gap-10 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div className="md:col-span-3 lg:col-span-1">
            <Link href="/" className="font-display text-2xl font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8a87c]">
              Зерно<span className="text-[#e8a87c]">.</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-paper/70">{tc("tagline")}</p>
          </div>

          {/* Телефон: «Магазин» | «Покупателям» с «Контактами» под ним. От 768 px — три колонки. */}
          <div className="grid grid-cols-2 gap-6 md:contents">
            {shop}
            <div className="space-y-8 md:contents">
              {customers}
              {contacts}
            </div>
          </div>
        </div>

        {showSwitcher && (
          <div className="mt-10 md:hidden">
            <p className={`${heading} pb-2`}>{tl("label")}</p>
            <LanguageSwitcher variant="segmented" />
          </div>
        )}

        <div className="mt-10 flex flex-col gap-4 border-t border-paper/10 pt-6 text-xs text-paper/60 md:flex-row md:items-center md:justify-between">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{t("copyright", { year: 2026 })}</span>
            <span aria-hidden>·</span>
            <span>
              {t("photo")}{" "}
              <a
                href="https://unsplash.com"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-paper focus-visible:outline-2 focus-visible:outline-[#e8a87c]"
              >
                Unsplash
              </a>
            </span>
            <AdminLinkWithDot />
          </p>
          {showSwitcher && (
            <div className="hidden items-center gap-3 md:flex">
              <span className="uppercase tracking-[0.14em]">{tl("label")}</span>
              <LanguageSwitcher variant="segmented" className="w-56" />
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}

// Ссылка на админку видна только админу; точка-разделитель — вместе с ней.
function AdminLinkWithDot() {
  return (
    <AdminLink
      withDot
      className="font-semibold text-[#e8a87c] hover:underline focus-visible:outline-2 focus-visible:outline-[#e8a87c]"
    />
  );
}
