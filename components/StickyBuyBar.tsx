"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { langAttr, localized } from "@/lib/i18n/localized";
import { AddToCart } from "./AddToCart";

type Props = {
  /** id обёртки основной кнопки «В корзину» на странице товара. */
  targetId: string;
  product: Omit<CartItem, "qty">;
  stock: number;
  /** Выбранная фасовка и помол, например «1 кг · Эспрессо». */
  detail?: string;
};

/**
 * Липкая панель покупки на телефоне: появляется внизу, когда основная кнопка
 * «В корзину» ушла вверх за экран, и прячется, когда показался футер,
 * чтобы не закрывать его. На широком экране не показывается.
 */
export function StickyBuyBar({ targetId, product, stock, detail }: Props) {
  const [pastButton, setPastButton] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const locale = useLocale();
  const name = localized(product, "name", locale);

  useEffect(() => {
    const target = document.getElementById(targetId);
    const footer = document.querySelector("footer");
    if (!target) return;

    // Считаем по положению на экране, а не через IntersectionObserver: тот молчит,
    // если страницу перескочили сразу с «кнопка ниже экрана» на «кнопка выше экрана»
    // (быстрый скролл, клавиша End, возврат назад с восстановлением прокрутки).
    let frame = 0;
    const update = () => {
      frame = 0;
      setPastButton(target.getBoundingClientRect().bottom < 0);
      setFooterVisible(footer ? footer.getBoundingClientRect().top < window.innerHeight : false);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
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
            <p lang={langAttr(name.lang, locale)} className="truncate font-display text-base font-semibold">{name.text}</p>
            <p className="text-sm tabular-nums">
              <span className="font-bold text-[#e8a87c]">{formatPrice(product.price)}</span>
              {detail && <span className="text-paper/70"> · {detail}</span>}
            </p>
          </div>
          <AddToCart large accent stock={stock} product={product} className="shrink-0" />
        </div>
      </div>
    </>
  );
}
