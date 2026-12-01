import { getTranslations } from "next-intl/server";
import { createClient } from "./supabase/server";

export type NavItem = { label: string; href: string };
// label — короткая подпись для шапки, name — полное название для шторки.
export type NavCategory = NavItem & { slug: string; name: string; items: NavItem[] };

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
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from("categories").select("id, slug, name").order("sort"),
    supabase
      .from("products")
      .select("category_id, slug, name")
      .eq("is_active", true)
      .order("name"),
  ]);

  return (categories ?? []).map((category) => ({
    slug: category.slug,
    name: category.name,
    label: category.slug in SHORT_LABEL ? t(SHORT_LABEL[category.slug as keyof typeof SHORT_LABEL]) : category.name,
    href: `/catalog?category=${category.slug}`,
    items: [
      { label: t("wholeSection", { name: category.name }), href: `/catalog?category=${category.slug}` },
      ...(products ?? [])
        .filter((p) => p.category_id === category.id)
        .map((p) => ({ label: p.name, href: `/product/${p.slug}` })),
    ],
  }));
}
