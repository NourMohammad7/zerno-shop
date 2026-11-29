"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { AddToCart } from "./AddToCart";

type Props = {
  /** id обёртки основной кнопки «В корзину» на странице товара. */
  targetId: string;
  product: Omit<CartItem, "qty">;
  stock: number;
};

/**
 * Липкая панель покупки на телефоне: появляется внизу, когда основная кнопка
 * «В корзину» ушла вверх за экран, и прячется, когда показался футер,
 * чтобы не закрывать его. На широком экране не показывается.
 */
export function StickyBuyBar({ targetId, product, stock }: Props) {
  const [pastButton, setPastButton] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    const footer = document.querySelector("footer");
    if (!target) return;

    // Кнопка ушла именно вверх: её нижний край выше верха экрана.
    const buttonObserver = new IntersectionObserver(([entry]) => {
      setPastButton(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    buttonObserver.observe(target);

    const footerObserver = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    if (footer) footerObserver.observe(footer);

    return () => {
      buttonObserver.disconnect();
      footerObserver.disconnect();
    };
  }, [targetId]);

  const visible = pastButton && !footerVisible;

  return (
    <>
      {/* Запас под панелью, чтобы она не закрывала конец контента. */}
      <div aria-hidden className={`md:hidden ${pastButton ? "h-24" : "h-0"}`} />
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-paper/10 bg-ink/95 text-paper backdrop-blur transition-transform duration-300 ease-out md:hidden ${
          visible ? "translate-y-0" : "translate-y-full"
        }`}
        inert={!visible}
        aria-hidden={!visible}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold">{product.name}</p>
            <p className="text-sm font-bold text-[#e8a87c] tabular-nums">{formatPrice(product.price)}</p>
          </div>
          <AddToCart large accent stock={stock} product={product} className="shrink-0" />
        </div>
      </div>
    </>
  );
}
