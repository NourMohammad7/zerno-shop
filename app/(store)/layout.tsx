import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AccountMenu } from "@/components/AccountMenu";
import { AdminLink } from "@/components/AdminLink";
import { CartLink } from "@/components/CartLink";
import { HeaderSearch } from "@/components/HeaderSearch";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MobileMenu } from "@/components/MobileMenu";
import { PREVIEW_COOKIE, switcherVisible } from "@/lib/i18n/locales";
import { getNavigation } from "@/lib/navigation";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // Один источник для шапки и мобильной шторки — категории и товары из базы.
  const categories = await getNavigation();
  const t = await getTranslations();
  // До запуска языков переключатели видят только тестировщики (D-1).
  const showSwitcher = switcherVisible((await cookies()).get(PREVIEW_COOKIE)?.value);

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:gap-6">
          <div className="flex items-center gap-1">
            <MobileMenu categories={categories} showSwitcher={showSwitcher} />
            <Link href="/" className="font-display text-2xl font-bold tracking-tight">
              Зерно<span className="text-accent">.</span>
            </Link>
          </div>
          <nav className="hidden items-center gap-5 text-sm font-semibold md:flex lg:gap-7">
            <Link href="/catalog" className="nav-link hover:text-accent">{t("header.catalog")}</Link>
            {categories.map((category) => (
              <Link key={category.slug} href={category.href} lang={category.lang} className="nav-link hover:text-accent">
                {category.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 md:gap-4">
            <HeaderSearch />
            {showSwitcher && <LanguageSwitcher variant="menu" className="hidden md:block" />}
            {/* Аккаунт: от 768 px — выпадающее меню, на телефоне — внизу шторки. */}
            <AccountMenu />
            <CartLink />
          </div>
        </div>
      </header>

      {/* data-storefront — по нему CSS даёт заголовкам разделов блик (только на витрине). */}
      <main className="flex-1" data-storefront>
        {children}
      </main>

      <footer className="mt-24 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-display text-xl font-bold text-ink">
              Зерно<span className="text-accent">.</span>
            </div>
            <p className="mt-1">{t("common.tagline")}</p>
            <p className="mt-1 text-xs">
              {t("footer.photo")}{" "}
              <a href="https://unsplash.com" className="underline underline-offset-2 hover:text-ink" target="_blank" rel="noreferrer">
                Unsplash
              </a>
            </p>
          </div>
          <nav className="flex gap-6 font-semibold">
            {[
              { href: "/catalog", label: t("footer.catalog") },
              { href: "/cart", label: t("footer.cart") },
              { href: "/account", label: t("footer.account") },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="nav-link hover:text-ink">
                {item.label}
              </Link>
            ))}
            <AdminLink className="nav-link text-accent hover:text-accent-dark" />
          </nav>
        </div>
      </footer>
    </>
  );
}
