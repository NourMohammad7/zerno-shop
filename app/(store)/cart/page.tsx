"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { langAttr, localized } from "@/lib/i18n/localized";
import { useEffect, useState } from "react";
import { ProductArt } from "@/components/ProductArt";
import { cart, cartKey, cartTotal, refreshCartPrices, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { joinVariant, weightText } from "@/lib/i18n/variant";

export default function CartPage() {
  const items = useCart();
  // Строки, у которых при открытии корзины поменялась цена.
  const [updated, setUpdated] = useState<Set<string>>(new Set());
  const t = useTranslations("cart");
  const tc = useTranslations("common");
  const tw = useTranslations("common.weight");
  const tg = useTranslations("product.grind");
  const locale = useLocale();

  useEffect(() => {
    refreshCartPrices().then((keys) => {
      if (keys.length) setUpdated(new Set(keys));
    });
  }, []);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-24 text-center">
        <h1 className="font-display text-4xl font-bold">{t("emptyTitle")}</h1>
        <p className="mt-3 text-muted">{t("emptyText")}</p>
        <Link href="/catalog" className="btn mt-8">{tc("goToCatalog")}</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <h1 className="font-display text-4xl font-bold md:text-5xl">{t("title")}</h1>
      {updated.size > 0 && (
        <p role="status" className="mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark">
          {t("pricesChanged")}
        </p>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y divide-line border-y border-line">
          {items.map((item) => {
            const key = cartKey(item);
            const name = localized(item, "name", locale);
            const detail = joinVariant(weightText(item.grams, item.variantLabel, tw), item.grind ? tg(item.grind) : null);
            return (
            <li key={key} className="flex gap-4 py-5">
              <Link href={`/product/${item.slug}`} className="w-24 shrink-0">
                <ProductArt art={item.art} color={item.color} imageUrl={item.image_url} name={name.text} />
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <Link href={`/product/${item.slug}`} lang={langAttr(name.lang, locale)} className="font-display text-lg font-semibold hover:text-accent">
                    {name.text}
                  </Link>
                  <span className="font-bold whitespace-nowrap tabular-nums">
                    {formatPrice(item.price * item.qty)}
                  </span>
                </div>
                {detail && <span className="text-sm font-semibold text-ink/80">{detail}</span>}
                <span className="text-sm text-muted tabular-nums">
                  {t("perItem", { price: formatPrice(item.price) })}
                  {updated.has(key) && (
                    <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent-dark">
                      {t("priceUpdated")}
                    </span>
                  )}
                </span>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border border-ink/25">
                    <button
                      aria-label={tc("less")}
                      className="h-9 w-9 cursor-pointer"
                      onClick={() => cart.setQty(key, item.qty - 1)}
                    >
                      −
                    </button>
                    <span className="w-7 text-center text-sm font-semibold tabular-nums">{item.qty}</span>
                    <button
                      aria-label={tc("more")}
                      className="h-9 w-9 cursor-pointer"
                      onClick={() => cart.setQty(key, item.qty + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    className="cursor-pointer text-sm text-muted underline underline-offset-4 hover:text-accent"
                    onClick={() => cart.remove(key)}
                  >
                    {t("remove")}
                  </button>
                </div>
              </div>
            </li>
            );
          })}
        </ul>

        <aside className="panel h-fit p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-muted">{t("total")}</span>
            <span className="text-2xl font-bold tabular-nums">{formatPrice(cartTotal(items))}</span>
          </div>
          <p className="mt-2 text-sm text-muted">{t("deliveryNote")}</p>
          <Link href="/checkout" className="btn mt-6 w-full">{t("checkout")}</Link>
          <Link href="/catalog" className="mt-4 block text-center text-sm font-semibold text-muted hover:text-ink">
            {t("continue")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
