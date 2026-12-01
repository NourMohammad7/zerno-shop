"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { langAttr, localized } from "@/lib/i18n/localized";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { cleanQuery, searchFilter } from "@/lib/search";
import { supabase } from "@/lib/session";
import { ProductArt } from "./ProductArt";

type Hit = {
  id: number;
  slug: string;
  name: string;
  name_kk: string | null;
  name_en: string | null;
  subtitle: string;
  subtitle_kk: string | null;
  subtitle_en: string | null;
  price: number;
  variants_count: number;
  art: string;
  color: string;
  image_url: string | null;
};

const MIN_CHARS = 2;
const LIMIT = 6;

/**
 * Живой поиск: подсказки по названию и вкусовым нотам после 2 символов.
 * Клавиатура: ↓/↑ — по подсказкам, Enter — открыть товар (или все результаты),
 * Esc — закрыть подсказки, повторный Esc — очистить поле.
 */
export function SearchBox({
  autoFocus = false,
  onNavigate,
  dropdownClassName = "left-0",
}: {
  autoFocus?: boolean;
  onNavigate?: () => void;
  /** Ширина и выравнивание списка подсказок; по умолчанию — во всю ширину поля. */
  dropdownClassName?: string;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const t = useTranslations("search");
  const tc = useTranslations("common");
  const locale = useLocale();
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const q = cleanQuery(query);
  const enough = q.length >= MIN_CHARS;

  useEffect(() => {
    if (!enough) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setStatus("loading");
      const { data } = await supabase()
        .from("products")
        .select("id, slug, name, name_kk, name_en, subtitle, subtitle_kk, subtitle_en, price, variants_count, art, color, image_url")
        .eq("is_active", true)
        .or(searchFilter(q))
        .order("name")
        .limit(LIMIT);
      if (cancelled) return;
      setHits((data ?? []) as Hit[]);
      setActive(-1);
      setStatus("done");
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, enough]);

  // Клик мимо закрывает подсказки.
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  const showList = open && enough && status === "done";
  const allResults = `/catalog?q=${encodeURIComponent(q)}`;

  const go = (href: string) => {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!showList || hits.length === 0) return;
      event.preventDefault();
      setOpen(true);
      // -1 — курсор в поле; дальше по кругу: поле → подсказки → поле.
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => {
        const next = i + step;
        if (next < -1) return hits.length - 1;
        if (next >= hits.length) return -1;
        return next;
      });
    } else if (event.key === "Enter") {
      if (!enough) return;
      event.preventDefault();
      go(active >= 0 && hits[active] ? `/product/${hits[active].slug}` : allResults);
    } else if (event.key === "Escape") {
      // Первый Esc закрывает подсказки (браузер у поля поиска сам стёр бы текст —
      // отменяем это), второй — очищает поле.
      if (open && enough) {
        event.preventDefault();
        setOpen(false);
      } else {
        setQuery("");
      }
      setActive(-1);
    }
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <label htmlFor={`${id}-input`} className="sr-only">{t("label")}</label>
      <div className="relative">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          id={`${id}-input`}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={t("placeholder")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="input min-h-11 rounded-full pl-10"
        />
      </div>

      {showList && (
        <div
          className={`absolute top-full right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-paper/10 bg-ink text-paper shadow-2xl shadow-ink/30 ${dropdownClassName}`}
        >
          {hits.length === 0 ? (
            <p role="status" className="px-4 py-4 text-sm">
              {t("nothing", { q })}{" "}
              <Link href="/catalog" onClick={() => go("/catalog")} className="font-semibold text-[#e8a87c] underline-offset-4 hover:underline">
                {tc("allCatalog")}
              </Link>
            </p>
          ) : (
            <>
              <ul id={`${id}-list`} role="listbox" aria-label={t("suggestions")} className="max-h-[60vh] overflow-y-auto p-2">
                {hits.map((hit, i) => {
                  const name = localized(hit, "name", locale);
                  const subtitle = localized(hit, "subtitle", locale);
                  return (
                  <li key={hit.id} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}>
                    <Link
                      href={`/product/${hit.slug}`}
                      onClick={(event) => {
                        event.preventDefault();
                        go(`/product/${hit.slug}`);
                      }}
                      onMouseEnter={() => setActive(i)}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 ${i === active ? "bg-paper/10" : ""}`}
                    >
                      <ProductArt art={hit.art} color={hit.color} imageUrl={hit.image_url} name={name.text} className="w-11 shrink-0 rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span lang={langAttr(name.lang, locale)} className="block truncate text-sm font-semibold">{name.text}</span>
                        <span lang={langAttr(subtitle.lang, locale)} className="block truncate text-xs text-paper/60">{subtitle.text}</span>
                      </span>
                      <span className="text-sm font-bold whitespace-nowrap text-[#e8a87c] tabular-nums">
                        {hit.variants_count > 1 && <span className="font-normal text-paper/60">{tc("from")} </span>}
                        {formatPrice(hit.price)}
                      </span>
                    </Link>
                  </li>
                  );
                })}
              </ul>
              <Link
                href={allResults}
                onClick={(event) => {
                  event.preventDefault();
                  go(allResults);
                }}
                className="flex min-h-11 items-center justify-center border-t border-paper/10 text-sm font-semibold text-[#e8a87c] hover:bg-paper/5"
              >
                {t("allResults")}
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
