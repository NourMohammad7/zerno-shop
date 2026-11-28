"use client";

import Link from "next/link";
import { useSession } from "@/lib/session";

export function UserLink() {
  const { ready, user } = useSession();

  // Пока сессия не прочитана, держим место, чтобы шапка не прыгала.
  if (!ready) return <span className="h-9 w-9 sm:w-16" aria-hidden />;

  if (!user) {
    return (
      <Link href="/login" className="nav-link text-sm font-semibold hover:text-accent">
        Войти
      </Link>
    );
  }

  const name = String(user.user_metadata?.full_name ?? "").trim();
  const initial = (name || user.email || "?").charAt(0).toUpperCase();

  return (
    <Link
      href="/account"
      title="Личный кабинет"
      className="flex items-center gap-2 text-sm font-semibold hover:text-accent"
    >
      <span className="grid h-9 w-9 place-items-center rounded-full border border-ink/20 bg-card font-display text-base">
        {initial}
      </span>
      <span className="hidden lg:inline">Кабинет</span>
    </Link>
  );
}
