"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ProductArt } from "./ProductArt";

type Props = {
  name: string;
  art: string;
  color: string;
  imageUrl: string | null;
  gallery: string[];
};

/**
 * Галерея товара: основное фото плюс дополнительные.
 * На телефоне листается свайпом (scroll-snap), на компьютере — стрелками
 * и миниатюрами; с клавиатуры — ← и → на сфокусированной галерее.
 * Если фото одно (или нет ни одного), показывается как раньше — без галереи.
 */
export function ProductGallery({ name, art, color, imageUrl, gallery }: Props) {
  const images = [imageUrl, ...gallery].filter((src): src is string => Boolean(src));
  const [index, setIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const t = useTranslations("product");

  if (images.length < 2) {
    return <ProductArt art={art} color={color} imageUrl={imageUrl} name={name} className="rounded-3xl" />;
  }

  const goTo = (i: number) => {
    const next = (i + images.length) % images.length;
    const track = trackRef.current;
    track?.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    setIndex(next);
  };

  // Номер кадра по положению прокрутки (после свайпа пальцем).
  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== index) setIndex(i);
  };

  return (
    <div role="region" aria-roledescription={t("gallery")} aria-label={t("photos", { name })}>
      <div className="relative">
        <div
          ref={trackRef}
          tabIndex={0}
          onScroll={onScroll}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              goTo(index + 1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              goTo(index - 1);
            }
          }}
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl bg-card outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <div key={src} className="h-full w-full shrink-0 snap-center" aria-hidden={i !== index}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={i === 0 ? name : t("photoN", { name, n: i + 1 })}
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        <span className="absolute right-3 bottom-3 rounded-full bg-ink/75 px-2.5 py-1 text-xs font-bold text-paper tabular-nums backdrop-blur">
          {index + 1} / {images.length}
        </span>
        <button
          type="button"
          aria-label={t("prevPhoto")}
          onClick={() => goTo(index - 1)}
          className="absolute top-1/2 left-3 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-paper/85 text-ink shadow-md backdrop-blur transition hover:bg-paper md:grid"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <button
          type="button"
          aria-label={t("nextPhoto")}
          onClick={() => goTo(index + 1)}
          className="absolute top-1/2 right-3 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-paper/85 text-ink shadow-md backdrop-blur transition hover:bg-paper md:grid"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>

      <div className="mt-3 flex gap-2" role="group" aria-label={t("thumbs")}>
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={t("thumbN", { n: i + 1 })}
            aria-current={i === index}
            onClick={() => goTo(i)}
            className={`h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
              i === index ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
