import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { langAttr, localized } from "@/lib/i18n/localized";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { AddToCart } from "./AddToCart";
import { FavoriteButton } from "./FavoriteButton";
import { ProductArt } from "./ProductArt";

export function ProductCard({ product }: { product: Product }) {
  const href = `/product/${product.slug}`;
  const onSale = product.old_price && product.old_price > product.price;
  const t = useTranslations("common");
  const tc = useTranslations("catalog");
  const locale = useLocale();
  const name = localized(product, "name", locale);
  const subtitle = localized(product, "subtitle", locale);
  const category = product.categories ? localized(product.categories, "name", locale) : null;

  return (
    <article className="group flex flex-col">
      <div className="relative">
        <Link href={href} className="block">
          <ProductArt
            art={product.art}
            color={product.color}
            imageUrl={product.image_url}
            name={name.text}
            className="transition duration-500 ease-out group-hover:-translate-y-1.5 group-hover:shadow-2xl group-hover:shadow-ink/15"
          />
          {(product.is_new || onSale) && (
            <span className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
              {product.is_new && (
                <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-paper shadow-md">{t("newBadge")}</span>
              )}
              {onSale && (
                <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-paper shadow-md">
                  −{Math.round((1 - product.price / product.old_price!) * 100)}%
                </span>
              )}
            </span>
          )}
          {product.stock > 0 && product.stock <= 5 && (
            <span className="absolute bottom-3 left-3 rounded-full bg-paper/90 px-2.5 py-1 text-xs font-bold text-ink backdrop-blur">
              {t("left", { count: product.stock })}
            </span>
          )}
        </Link>
        <FavoriteButton productId={product.id} className="absolute top-3 right-3" />
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        {category && (
          <span lang={langAttr(category.lang, locale)} className="mb-1 text-[11px] font-bold tracking-[0.16em] text-accent uppercase">
            {category.text}
          </span>
        )}
        <Link
          href={href}
          lang={langAttr(name.lang, locale)}
          className="font-display text-lg leading-snug font-semibold transition-colors hover:text-accent"
        >
          {name.text}
        </Link>
        <p lang={langAttr(subtitle.lang, locale)} className="mt-1 text-sm text-muted">
          {subtitle.text.replace(/(\d) (?=\S)/g, "$1 ")}
        </p>
        <div className="mt-auto flex flex-col items-start gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-2 whitespace-nowrap">
            <span className="text-base font-bold tabular-nums">
              {product.variants_count > 1 && <span className="font-normal text-muted">{t("from")} </span>}
              {formatPrice(product.price)}
            </span>
            {onSale && (
              <span className="text-sm text-muted line-through tabular-nums">
                {formatPrice(product.old_price!)}
              </span>
            )}
          </div>
          {/* Если нужно выбрать вес или помол — ведём на страницу товара. */}
          {product.variants_count > 1 || product.grind_options ? (
            <Link href={href} className={`btn btn-sm whitespace-nowrap ${product.stock < 1 ? "pointer-events-none opacity-50" : ""}`}>
              {product.stock < 1 ? t("outOfStock") : tc("choose")}
            </Link>
          ) : (
            <AddToCart
              stock={product.stock}
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name,
                name_kk: product.name_kk,
                name_en: product.name_en,
                price: product.price,
                art: product.art,
                color: product.color,
                image_url: product.image_url,
              }}
            />
          )}
        </div>
      </div>
    </article>
  );
}
