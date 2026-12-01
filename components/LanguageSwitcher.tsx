"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { setLocale } from "@/app/actions/locale";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/locales";

/** Событие, по которому меню в шапке закрывают друг друга (язык ↔ аккаунт). */
export const HEADER_MENU_EVENT = "zerno:header-menu";

/**
 * Переключатель языка (AD-3): один компонент, два вида.
 * menu — кнопка с глобусом в шапке (от 768 px), segmented — три ячейки
 * в шторке и в футере. Язык записывает только серверное действие setLocale,
 * потом router.refresh(): адрес, прокрутка, корзина и введённое в формы остаются.
 */
export function LanguageSwitcher({ variant, className = "" }: { variant: "menu" | "segmented"; className?: string }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Нажатый язык выглядит выбранным сразу, ещё до ответа сервера.
  const [picked, setPicked] = useState<Locale | null>(null);
  const current = pending && picked ? picked : locale;

  function choose(next: Locale) {
    if (next === locale) return;
    setPicked(next);
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return variant === "menu" ? (
    <LanguageMenu current={current} pending={pending} onChoose={choose} className={className} />
  ) : (
    <Segmented current={current} pending={pending} onChoose={choose} className={className} />
  );
}

type ViewProps = { current: Locale; pending: boolean; onChoose: (l: Locale) => void; className: string };

function Segmented({ current, pending, onChoose, className }: ViewProps) {
  const t = useTranslations("language");

  return (
    <div role="group" aria-label={t("label")} className={`grid grid-cols-3 gap-1 rounded-full border border-paper/20 p-1 ${className}`}>
      {LOCALES.map((l) => {
        const active = l === current;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={active}
            aria-label={LOCALE_NAMES[l].name}
            onClick={() => onChoose(l)}
            className={`min-h-11 cursor-pointer rounded-full text-sm font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-[#e8a87c] ${
              active ? "bg-paper text-ink" : "text-paper/80 hover:bg-paper/10"
            } ${pending && !active ? "opacity-60" : ""}`}
          >
            {LOCALE_NAMES[l].code}
          </button>
        );
      })}
    </div>
  );
}

function LanguageMenu({ current, pending, onChoose, className }: ViewProps) {
  const t = useTranslations("language");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // Меню аккаунта и меню языка не открыты одновременно.
  useEffect(() => {
    const onOther = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setOpen(false);
    };
    window.addEventListener(HEADER_MENU_EVENT, onOther);
    return () => window.removeEventListener(HEADER_MENU_EVENT, onOther);
  }, [id]);

  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent(HEADER_MENU_EVENT, { detail: id }));
    const items = () => [...(menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitemradio']") ?? [])];
    // Фокус — на текущем языке.
    (items().find((el) => el.getAttribute("aria-checked") === "true") ?? items()[0])?.focus();

    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key === "Tab") {
        setOpen(false);
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLElement);
      const next =
        event.key === "Home" ? 0
        : event.key === "End" ? list.length - 1
        : event.key === "ArrowDown" ? (at + 1) % list.length
        : (at - 1 + list.length) % list.length;
      list[next]?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, id]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-label={t("button", { name: LOCALE_NAMES[current].name })}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition hover:bg-ink/5"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span lang={current} className="hidden xl:inline">{LOCALE_NAMES[current].code}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className={`hidden transition-transform xl:block ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div
        ref={menuRef}
        id={`${id}-menu`}
        role="menu"
        aria-label={t("label")}
        hidden={!open}
        className="absolute top-full right-0 z-40 mt-2 w-56 rounded-2xl border border-line bg-card p-2 shadow-xl shadow-ink/10"
      >
        {LOCALES.map((l) => {
          const active = l === current;
          return (
            <button
              key={l}
              type="button"
              role="menuitemradio"
              aria-checked={active}
              lang={l}
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
                onChoose(l);
              }}
              className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm outline-none hover:bg-paper focus-visible:bg-paper ${
                pending && !active ? "opacity-60" : ""
              }`}
            >
              <span aria-hidden className="w-4 text-accent">{active ? "✓" : ""}</span>
              <span className="flex-1 font-semibold">{LOCALE_NAMES[l].name}</span>
              <span className="text-xs text-muted">{LOCALE_NAMES[l].code}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
