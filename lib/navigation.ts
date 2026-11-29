import { createClient } from "./supabase/server";

export type NavItem = { label: string; href: string };
// label — короткая подпись для шапки, name — полное название для шторки.
export type NavCategory = NavItem & { slug: string; name: string; items: NavItem[] };

// Короткие подписи для шапки; полное название категории — в шторке и каталоге.
const SHORT_LABEL: Record<string, string> = { coffee: "Кофе" };

/**
 * Единый источник меню магазина: категории из базы и товары внутри них.
 * Его используют и десктопная шапка, и мобильная шторка, поэтому новая
 * категория или товар из админки сами появляются в обоих меню.
 */
export async function getNavigation(): Promise<NavCategory[]> {
  const supabase = await createClient();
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
    label: SHORT_LABEL[category.slug] ?? category.name,
    href: `/catalog?category=${category.slug}`,
    items: [
      { label: `Весь раздел «${category.name}»`, href: `/catalog?category=${category.slug}` },
      ...(products ?? [])
        .filter((p) => p.category_id === category.id)
        .map((p) => ({ label: p.name, href: `/product/${p.slug}` })),
    ],
  }));
}
