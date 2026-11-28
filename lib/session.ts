"use client";

import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { createClient } from "./supabase/client";

// Сессия покупателя и его избранное — общие для всех компонентов на странице.
// Вход и выход идут через браузерный клиент, поэтому onAuthStateChange
// сразу обновляет шапку, кнопки избранного и прочее без перезагрузки.

type State = {
  ready: boolean;
  user: User | null;
  favorites: Set<number>;
};

const INITIAL: State = { ready: false, user: null, favorites: new Set() };
const listeners = new Set<() => void>();

let state: State = INITIAL;
let started = false;
let client: ReturnType<typeof createClient> | null = null;

export function supabase() {
  client ??= createClient();
  return client;
}

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

async function loadFavorites(user: User | null) {
  if (!user) return set({ favorites: new Set() });
  const { data } = await supabase().from("favorites").select("product_id");
  // Пока шёл запрос, пользователь мог выйти.
  if (state.user?.id !== user.id) return;
  set({ favorites: new Set((data ?? []).map((row) => Number(row.product_id))) });
}

function start() {
  if (started) return;
  started = true;
  supabase().auth.onAuthStateChange((event, session) => {
    const user = session?.user ?? null;
    const changed = user?.id !== state.user?.id;
    set({ ready: true, user });
    if (changed || event === "INITIAL_SESSION") void loadFavorites(user);
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession() {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

export const favorites = {
  /** Возвращает false, если нужно сначала войти. */
  async toggle(productId: number): Promise<boolean> {
    const user = state.user;
    if (!user) return false;

    const had = state.favorites.has(productId);
    const next = new Set(state.favorites);
    if (had) next.delete(productId);
    else next.add(productId);
    set({ favorites: next });

    const { error } = had
      ? await supabase().from("favorites").delete().eq("product_id", productId)
      : await supabase().from("favorites").insert({ product_id: productId });

    if (error) {
      console.error("favorites toggle failed", error);
      void loadFavorites(user);
    }
    return true;
  },
};
