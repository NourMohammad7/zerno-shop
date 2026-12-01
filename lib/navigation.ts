import { getLocale, getTranslations } from "next-intl/server";
import { localized } from "./i18n/localized";
import { createClient } from "./supabase/server";

// lang — язык подписи, если он не совпадает с языком страницы (нет перевода).
export type NavItem = { label: string; href: string; lang?: string };
// label — короткая подпись для шапки, name — полное название для шторки.
export type NavCategory = NavItem & { slug: string; name: string; nameLang?: string; items: NavItem[] };

// Короткие подписи для шапки (ключи nav.*); полное название — в шторке и каталоге.
const SHORT_LABEL = { coffee: "coffeeShort" } as const;

/**
 * Единый источник меню магазина: категории из базы и товары внутри них.
 * Его используют и десктопная шапка, и мобильная шторка, поэтому новая
 * категория или товар из админки сами появляются в обоих меню.
 */
export async function getNavigation(): Promise<NavCategory[]> {
  const supabase = await createClient();
  const t = await getTranslations("nav");
  const locale = await getLocale();
  const lang = (l: string) => (l === locale ? undefined : l);
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from("categories").select("id, slug, name, name_kk, name_en").order("sort"),
    supabase
      .from("products")
      .select("category_id, slug, name, name_kk, name_en")
      .eq("is_active", true)
      .order("name"),
  ]);

  return (categories ?? []).map((category) => {
    const name = localized(category, "name", locale);
    const short = category.slug in SHORT_LABEL;
    return {
      slug: category.slug,
      name: name.text,
      nameLang: lang(name.lang),
      label: short ? t(SHORT_LABEL[category.slug as keyof typeof SHORT_LABEL]) : name.text,
      lang: short ? undefined : lang(name.lang),
      href: `/catalog?category=${category.slug}`,
      items: [
        { label: t("wholeSection", { name: name.text }), href: `/catalog?category=${category.slug}` },
        ...(products ?? [])
          .filter((p) => p.category_id === category.id)
          .map((p) => {
            const n = localized(p, "name", locale);
            return { label: n.text, lang: lang(n.lang), href: `/product/${p.slug}` };
          })
          .sort((a, b) => a.label.localeCompare(b.label, locale)),
      ],
    };
  });
}
