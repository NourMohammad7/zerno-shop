"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import type { NavCategory } from "@/lib/navigation";
import { supabase, useSession } from "@/lib/session";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "./LanguageSwitcher";

/**
 * Мобильное меню (до 768 px): кнопка ☰ открывает шторку слева.
 * Закрывается по ✕, по затемнённому фону, по Esc и по нажатию любой ссылки внутри.
 * Пока шторка открыта, страница под ней не прокручивается, а фокус клавиатуры
 * не уходит из шторки.
 */
export function MobileMenu({ categories, showSwitcher = false }: { categories: NavCategory[]; showSwitcher?: boolean }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const t = useTranslations("header");
  const tc = useTranslations("common");
  // Шторку рендерим порталом в body: шапка с backdrop-blur стала бы для неё
  // системой координат, и fixed-слой оказался бы высотой с шапку.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      // Держим Tab внутри шторки.
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    const opener = openerRef.current;
    return () => {
      html.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  // На широком экране шторка не нужна — закрываем, если окно расширили.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const onChange = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        aria-label={t("openMenu")}
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => setOpen(true)}
        className="-ml-2 grid h-11 w-11 cursor-pointer place-items-center rounded-full transition hover:bg-ink/5 md:hidden"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {mounted && createPortal(
      <div
        id={`${id}-menu`}
        className={`fixed inset-0 z-50 md:hidden ${open ? "" : "pointer-events-none"}`}
        inert={!open}
      >
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/55 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t("shopMenu")}
          // Любая ссылка внутри шторки закрывает её — и смена страницы,
          // и переход внутри каталога (меняются только параметры адреса).
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setOpen(false);
          }}
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-ink text-paper shadow-2xl transition-transform duration-300 ease-out ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-paper/10 px-4">
            <Link href="/" className="font-display text-2xl font-bold tracking-tight">
              Зерно<span className="text-accent">.</span>
            </Link>
            <button
              ref={closeRef}
              type="button"
              aria-label={t("closeMenu")}
              onClick={() => setOpen(false)}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full transition hover:bg-paper/10"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-3" aria-label={t("sections")}>
            <Link href="/catalog" className="flex min-h-11 items-center rounded-xl px-3 text-base font-semibold hover:bg-paper/10">
              {tc("allCatalog")}
            </Link>
            <ul>
              {categories.map((category) => {
                const isOpen = expanded === category.slug;
                const panelId = `${id}-${category.slug}`;
                return (
                  <li key={category.slug}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setExpanded(isOpen ? null : category.slug)}
                      className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-base font-semibold hover:bg-paper/10"
                    >
                      <span lang={category.nameLang}>{category.name}</span>
                      <svg
                        width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden
                        className={`text-paper/60 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    <div
                      id={panelId}
                      className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                    >
                      <ul className="overflow-hidden" inert={!isOpen}>
                        {category.items.map((item, i) => (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              lang={item.lang}
                              className={`flex min-h-11 items-center rounded-xl pr-3 pl-7 text-sm hover:bg-paper/10 ${
                                i === 0 ? "font-semibold text-[#e8a87c]" : "text-paper/80"
                              }`}
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          <MenuAccount />
          {showSwitcher && <MenuLanguage />}
        </div>
      </div>,
      document.body,
      )}
    </>
  );
}

const noopSubscribe = () => () => {};

// Последний блок шторки — переключатель языка; закреплён, виден без прокрутки.
function MenuLanguage() {
  const t = useTranslations("language");
  return (
    <div className="shrink-0 border-t border-paper/10 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <p className="pb-2 text-xs tracking-wide text-paper/60 uppercase">{t("label")}</p>
      <LanguageSwitcher variant="segmented" />
    </div>
  );
}

// Низ шторки: вход и регистрация для гостя или разделы кабинета для вошедшего.
function MenuAccount() {
  const { ready, user } = useSession();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const tc = useTranslations("common");

  if (!ready) return <div className="h-28 shrink-0 border-t border-paper/10" aria-hidden />;

  if (!user) {
    return (
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-paper/10 p-4">
        <Link href="/login" className="btn min-h-11 bg-paper text-ink hover:bg-accent hover:text-paper">
          {tc("signIn")}
        </Link>
        <Link href="/register" className="btn-outline min-h-11 border-paper/40 text-paper hover:border-paper">
          {tc("register")}
        </Link>
      </div>
    );
  }

  const name = String(user.user_metadata?.full_name ?? "").trim() || user.email;
  const links = [
    { href: "/account", label: tc("myOrders") },
    { href: "/account/favorites", label: tc("favorites") },
    { href: "/account/profile", label: tc("settings") },
    ...(user.app_metadata?.role === "admin" ? [{ href: "/admin", label: tc("adminPanel") }] : []),
  ];

  return (
    <div className="shrink-0 border-t border-paper/10 px-2 py-3">
      <p className="truncate px-3 pb-1 text-xs text-paper/60">{name}</p>
      {links.map((link) => (
        <Link key={link.href} href={link.href} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold hover:bg-paper/10">
          {link.label}
        </Link>
      ))}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await supabase().auth.signOut();
            router.replace("/");
            router.refresh();
          })
        }
        className="flex min-h-11 w-full cursor-pointer items-center rounded-xl px-3 text-left text-sm font-semibold text-[#e8a87c] hover:bg-paper/10"
      >
        {pending ? tc("signingOut") : tc("signOut")}
      </button>
    </div>
  );
}
