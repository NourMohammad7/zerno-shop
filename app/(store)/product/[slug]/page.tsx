import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { langAttr, localized } from "@/lib/i18n/localized";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ProductBuy } from "@/components/ProductBuy";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductCard } from "@/components/ProductCard";
import { createClient } from "@/lib/supabase/server";
import { sortedVariants, type Product } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, categories(slug, name, name_kk, name_en), product_variants(*)")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  return data as Product | null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  const locale = await getLocale();
  return { title: localized(product, "name", locale).text, description: localized(product, "subtitle", locale).text };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const supabase = await createClient();
  const t = await getTranslations();
  const locale = await getLocale();
  const name = localized(product, "name", locale);
  const subtitle = localized(product, "subtitle", locale);
  const description = localized(product, "description", locale);
  const category = product.categories ? localized(product.categories, "name", locale) : null;
  const { data: related } = product.category_id
    ? await supabase
        .from("products")
        .select("*, categories(slug, name, name_kk, name_en)")
        .eq("is_active", true)
        .eq("category_id", product.category_id)
        .neq("id", product.id)
        .limit(4)
    : { data: [] };

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <nav className="text-sm text-muted">
        <Link href="/catalog" className="hover:text-ink">{t("catalog.title")}</Link>
        {product.categories && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/catalog?category=${product.categories.slug}`} lang={langAttr(category!.lang, locale)} className="hover:text-ink">
              {category!.text}
            </Link>
          </>
        )}
      </nav>

      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <ProductGallery
          name={name.text}
          art={product.art}
          color={product.color}
          imageUrl={product.image_url}
          gallery={product.gallery ?? []}
        />
        <div className="md:pt-6">
          <h1 lang={langAttr(name.lang, locale)} className="font-display text-4xl leading-tight font-bold md:text-5xl">{name.text}</h1>
          <p lang={langAttr(subtitle.lang, locale)} className="mt-3 text-lg text-muted">{subtitle.text}</p>

          <ProductBuy
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              name_kk: product.name_kk,
              name_en: product.name_en,
              art: product.art,
              color: product.color,
              image_url: product.image_url,
            }}
            variants={sortedVariants(product)}
            grinds={product.grind_options}
          />
          <FavoriteButton productId={product.id} variant="full" className="mt-3" />

          {description.text && (
            <p lang={langAttr(description.lang, locale)} className="mt-9 border-t border-line pt-7 leading-relaxed whitespace-pre-line text-ink/85">
              {description.text}
            </p>
          )}
        </div>
      </div>

      {related && related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-3xl font-bold">{t("product.related")}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {(related as Product[]).map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
