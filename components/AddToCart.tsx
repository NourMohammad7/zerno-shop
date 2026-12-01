"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cart, type CartItem } from "@/lib/cart";

type Props = {
  product: Omit<CartItem, "qty">;
  stock: number;
  withQty?: boolean;
  /** Крупная кнопка (не ниже 44 px) без выбора количества — для липкой панели. */
  large?: boolean;
  /** Медная кнопка — для тёмного фона, где обычная тёмная кнопка теряется. */
  accent?: boolean;
  className?: string;
};

export function AddToCart({ product, stock, withQty = false, large = false, accent = false, className = "" }: Props) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const t = useTranslations("product");
  const tc = useTranslations("common");

  if (stock < 1) {
    return (
      <button className={`btn-outline ${className}`} disabled>
        {tc("outOfStock")}
      </button>
    );
  }

  function add() {
    cart.add(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {withQty && (
        <div className="flex items-center rounded-full border border-ink/25">
          <button
            type="button"
            aria-label={tc("less")}
            className="h-11 w-11 cursor-pointer text-lg"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
          <button
            type="button"
            aria-label={tc("more")}
            className="h-11 w-11 cursor-pointer text-lg"
            onClick={() => setQty((q) => Math.min(Math.min(stock, 99), q + 1))}
          >
            +
          </button>
        </div>
      )}
      <button
        type="button"
        className={`${withQty || large ? "btn min-h-11" : "btn btn-sm"} whitespace-nowrap active:scale-95 ${
          added ? "bg-leaf hover:bg-leaf" : accent ? "bg-accent hover:bg-paper hover:text-ink" : ""
        }`}
        onClick={add}
      >
        <span key={String(added)} className={added ? "pop inline-block" : "inline-block"}>
          {added ? t("added") : t("addToCart")}
        </span>
      </button>
      {withQty && added && (
        <Link href="/cart" className="text-sm font-semibold text-accent underline underline-offset-4">
          {t("goToCart")}
        </Link>
      )}
    </div>
  );
}
