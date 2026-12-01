"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { SearchBox } from "./SearchBox";

/**
 * Поиск в шапке. От 1280 px — поле прямо в шапке (уже оно не помещается рядом с меню).
 * Уже — кнопка-лупа: раскрывает поле на всю ширину под шапкой.
 */
export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const t = useTranslations("search");

  return (
    <>
      <div className="hidden w-56 xl:block">
        {/* Поле узкое — список подсказок шире, выровнен по правому краю поля. */}
        <SearchBox dropdownClassName="w-96" />
      </div>

      <button
        type="button"
        aria-label={open ? t("close") : t("open")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-11 w-11 cursor-pointer place-items-center rounded-full transition hover:bg-ink/5 xl:hidden"
      >
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
        )}
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full border-b border-line bg-paper/95 px-5 py-3 backdrop-blur xl:hidden">
          <div className="mx-auto max-w-6xl">
            <SearchBox autoFocus onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
