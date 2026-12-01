import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AccountMenu } from "@/components/AccountMenu";
import { CartLink } from "@/components/CartLink";
import { Footer } from "@/components/Footer";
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

      <Footer categories={categories} showSwitcher={showSwitcher} />
    </>
  );
}
