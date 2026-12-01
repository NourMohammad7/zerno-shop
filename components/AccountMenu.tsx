"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { supabase, useSession } from "@/lib/session";
import { HEADER_MENU_EVENT } from "./LanguageSwitcher";

/**
 * Меню аккаунта в шапке (от 768 px; на телефоне то же самое — внизу шторки).
 * Вошедшему: Мои заказы, Избранное, Настройки, Выйти (и Админ-панель для админа).
 * Гостю: Войти и Регистрация.
 * Открывается по клику, закрывается по Esc, клику мимо и выбору пункта;
 * стрелки вверх/вниз ходят по пунктам.
 */
export function AccountMenu() {
  const { ready, user } = useSession();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const t = useTranslations("header");
  const tc = useTranslations("common");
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
    const items = () => [...(menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])];
    items()[0]?.focus();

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
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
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

  // Пока сессия не прочитана, держим место, чтобы шапка не прыгала.
  if (!ready) return <span className="hidden h-9 w-24 md:block" aria-hidden />;

  const name = String(user?.user_metadata?.full_name ?? "").trim();
  const initial = (name || user?.email || "?").charAt(0).toUpperCase();
  const isAdmin = user?.app_metadata?.role === "admin";

  const item =
    "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-paper outline-none hover:bg-paper/10 focus-visible:bg-paper/10";

  return (
    <div ref={rootRef} className="relative hidden md:block">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full pr-2 pl-1 text-sm font-semibold transition hover:text-accent"
      >
        {user ? (
          <span className="grid h-9 w-9 place-items-center rounded-full border border-ink/20 bg-card font-display text-base">
            {initial}
          </span>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="ml-2">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
          </svg>
        )}
        <span className="hidden lg:inline">{user ? t("account") : tc("signIn")}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div
        ref={menuRef}
        id={`${id}-menu`}
        role="menu"
        aria-label={user ? t("accountMenu") : t("signInMenu")}
        hidden={!open}
        // Выбор пункта закрывает меню.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("[role='menuitem']")) setOpen(false);
        }}
        className="absolute top-full right-0 z-40 mt-2 w-64 rounded-2xl border border-paper/10 bg-ink p-2 text-paper shadow-2xl shadow-ink/30"
      >
        {user ? (
          <>
            <p className="truncate px-3 pt-1 pb-2 text-xs text-paper/60">{name || user.email}</p>
            <Link role="menuitem" href="/account" className={item}>{tc("myOrders")}</Link>
            <Link role="menuitem" href="/account/favorites" className={item}>{tc("favorites")}</Link>
            <Link role="menuitem" href="/account/profile" className={item}>{tc("settings")}</Link>
            {isAdmin && (
              <Link role="menuitem" href="/admin" className={`${item} text-[#e8a87c]`}>{tc("adminPanel")}</Link>
            )}
            <div className="my-1 border-t border-paper/10" />
            <button
              role="menuitem"
              type="button"
              disabled={pending}
              className={item}
              onClick={() =>
                startTransition(async () => {
                  await supabase().auth.signOut();
                  router.replace("/");
                  router.refresh();
                })
              }
            >
              {pending ? tc("signingOut") : tc("signOut")}
            </button>
          </>
        ) : (
          <>
            <Link role="menuitem" href="/login" className="btn mb-1 min-h-11 w-full bg-accent outline-none hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-paper">
              {tc("signIn")}
            </Link>
            <Link role="menuitem" href="/register" className={item}>{tc("createAccount")}</Link>
          </>
        )}
      </div>
    </div>
  );
}
