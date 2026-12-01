"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { joinVariant, weightText } from "@/lib/i18n/variant";
import { GRINDS, type Grind, type ProductVariant } from "@/lib/types";
import { AddToCart } from "./AddToCart";
import { StickyBuyBar } from "./StickyBuyBar";

type Props = {
  product: {
    id: number;
    slug: string;
    name: string;
    name_kk?: string | null;
    name_en?: string | null;
    art: string;
    color: string;
    image_url: string | null;
  };
  variants: ProductVariant[];
  grinds: Grind[] | null;
};

/**
 * Покупка на странице товара: фасовка (карточки с ценой, как «издания»),
 * помол (цену не меняет), количество и кнопка. Выбор попадает в корзину,
 * а оттуда — в заказ, личный кабинет и админку. Липкая панель на телефоне
 * показывает тот же выбор.
 */
export function ProductBuy({ product, variants, grinds }: Props) {
  const firstInStock = variants.find((v) => v.stock > 0) ?? variants[0];
  const [variantId, setVariantId] = useState(firstInStock?.id);
  const [grind, setGrind] = useState<Grind | null>(grinds?.[0] ?? null);
  const variant = variants.find((v) => v.id === variantId) ?? firstInStock;
  const t = useTranslations("product");
  const tw = useTranslations("common.weight");
  const tc = useTranslations("common");
  if (!variant) return null;
  const weight = (v: ProductVariant) => weightText(v.grams, v.label, tw);

  const onSale = variant.old_price && variant.old_price > variant.price;
  const smallest = variants.find((v) => v.grams && v.grams < 1000);
  const kilo = variants.find((v) => v.grams === 1000);
  // «1 кг выгоднее» — сравниваем с тем же весом в маленьких пачках.
  const kiloSaving = smallest?.grams && kilo ? Math.round((1000 / smallest.grams) * smallest.price - kilo.price) : 0;

  const cartProduct = {
    ...product,
    variantId: variant.id,
    variantLabel: variant.label,
    grams: variant.grams,
    grind,
    price: variant.price,
  };
  const grindText = grind ? t(`grind.${grind}`) : null;

  return (
    <>
      <div className="mt-7 flex items-baseline gap-3">
        <span className="text-3xl font-bold tabular-nums">{formatPrice(variant.price)}</span>
        {onSale && <span className="text-lg text-muted line-through tabular-nums">{formatPrice(variant.old_price!)}</span>}
      </div>
      <p className={`mt-2 text-sm font-semibold ${variant.stock > 0 ? "text-leaf" : "text-muted"}`}>
        {variant.stock > 5 ? t("inStock") : variant.stock > 0 ? t("leftPcs", { count: variant.stock }) : tc("outOfStock")}
      </p>

      {variants.length > 1 && (
        <fieldset className="mt-7">
          <legend className="label">{t("weight")}</legend>
          <div role="radiogroup" aria-label={t("weight")} className="grid grid-cols-2 gap-3">
            {variants.map((v) => {
              const active = v.id === variant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setVariantId(v.id)}
                  className={`relative min-h-11 cursor-pointer rounded-2xl border bg-card px-4 py-3 text-left transition ${
                    active ? "border-ink shadow-md" : "border-line hover:border-ink/40"
                  } ${v.stock < 1 ? "opacity-60" : ""}`}
                >
                  {active && <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-r bg-accent" />}
                  <span className="block font-display text-lg font-semibold">{weight(v)}</span>
                  <span className="block text-sm font-bold tabular-nums">{formatPrice(v.price)}</span>
                  <span className="block text-xs text-muted">
                    {v.stock < 1
                      ? tc("outOfStock")
                      : v.grams === 1000 && kiloSaving > 0
                        ? t("cheaperBy", { amount: formatPrice(kiloSaving) })
                        : v.grams
                          ? t("per100", { price: formatPrice(Math.round((v.price / v.grams) * 100)) })
                          : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {grinds && (
        <fieldset className="mt-5">
          <legend className="label">{t("grindTitle")}</legend>
          <div role="radiogroup" aria-label={t("grindTitle")} className="flex flex-wrap gap-2">
            {GRINDS.filter((g) => grinds.includes(g.value)).map((g) => {
              const active = g.value === grind;
              return (
                <button
                  key={g.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setGrind(g.value)}
                  className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold transition ${
                    active ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
                  }`}
                >
                  {t(`grind.${g.value}`)}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">{t("grindNote")}</p>
        </fieldset>
      )}

      <div id="main-buy" className="mt-7">
        {/* key сбрасывает «Добавлено ✓» и количество при смене фасовки. */}
        <AddToCart key={variant.id} withQty stock={variant.stock} product={cartProduct} />
      </div>

      <StickyBuyBar
        targetId="main-buy"
        stock={variant.stock}
        product={cartProduct}
        detail={joinVariant(weight(variant), grindText)}
      />
    </>
  );
}
