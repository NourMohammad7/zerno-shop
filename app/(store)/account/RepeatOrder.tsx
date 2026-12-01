"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { cart, type CartItem } from "@/lib/cart";

export type RepeatItem = Omit<CartItem, "qty"> & { stock: number };

/** Кладёт в корзину то, что ещё продаётся, — ту же фасовку и помол по текущим ценам. */
export function RepeatOrder({ items }: { items: (RepeatItem & { qty: number })[] }) {
  const router = useRouter();
  const t = useTranslations("account");

  function repeat() {
    for (const item of items) {
      cart.add(
        {
          id: item.id,
          variantId: item.variantId,
          variantLabel: item.variantLabel,
          grams: item.grams,
          grind: item.grind,
          slug: item.slug,
          name: item.name,
          name_kk: item.name_kk,
          name_en: item.name_en,
          price: item.price,
          art: item.art,
          color: item.color,
          image_url: item.image_url,
        },
        item.qty,
      );
    }
    router.push("/cart");
  }

  return (
    <button type="button" onClick={repeat} className="btn btn-sm">
      {t("repeat")}
    </button>
  );
}
