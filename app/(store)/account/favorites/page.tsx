import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/ProductCard";
import { requireUser } from "@/lib/auth";
import type { Product } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("favorites") };
}

export default async function FavoritesPage() {
  const { supabase } = await requireUser("/account/favorites");
  const { data } = await supabase
    .from("favorites")
    .select("created_at, products(*, categories(slug, name, name_kk, name_en))")
    .order("created_at", { ascending: false });

  const products = ((data ?? []) as unknown as { products: Product | null }[])
    .map((row) => row.products)
    .filter((p): p is Product => p !== null && p.is_active);

  if (products.length === 0) {
    const t = await getTranslations();
    return (
      <div className="panel p-10 text-center">
        <p className="font-display text-2xl font-semibold">{t("account.favEmptyTitle")}</p>
        <p className="mt-2 text-sm text-muted">{t("account.favEmptyText")}</p>
        <Link href="/catalog" className="btn mt-6">{t("common.goToCatalog")}</Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
