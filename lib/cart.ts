"use client";

import { useSyncExternalStore } from "react";
import { supabase } from "./session";
import type { Grind } from "./types";

export type CartItem = {
  /** id товара. */
  id: number;
  /** Фасовка; у позиций, добавленных до вариантов или с карточки, может быть пустой —
   *  refreshCartPrices подставит первую фасовку товара. */
  variantId?: number | null;
  variantLabel?: string | null;
  /** Вес фасовки в граммах — для подписи на языке покупателя (AD-10). */
  grams?: number | null;
  grind?: Grind | null;
  slug: string;
  /** Название по-русски; переводы — для показа на языке покупателя (AD-10). */
  name: string;
  name_kk?: string | null;
  name_en?: string | null;
  price: number;
  art: string;
  color: string;
  image_url: string | null;
  qty: number;
};

const KEY = "zerno-cart";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();

let cache: CartItem[] = EMPTY;
let loaded = false;

/** Ключ строки корзины: один товар в разной фасовке или с разным помолом — разные строки. */
export function cartKey(item: Pick<CartItem, "id" | "variantId" | "grind">) {
  return `${item.variantId ? `v${item.variantId}` : `p${item.id}`}:${item.grind ?? ""}`;
}

function read() {
  if (!loaded) {
    loaded = true;
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      cache = Array.isArray(parsed) ? parsed : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

function write(next: CartItem[]) {
  cache = next;
  loaded = true;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Корзина меняется и в других вкладках.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      loaded = false;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

// Складывает одинаковые строки (например, старую позицию без фасовки и новую с ней).
function merge(items: CartItem[]) {
  const byKey = new Map<string, CartItem>();
  for (const item of items) {
    const key = cartKey(item);
    const prev = byKey.get(key);
    byKey.set(key, prev ? { ...prev, qty: Math.min(prev.qty + item.qty, 99) } : item);
  }
  return [...byKey.values()];
}

export const cart = {
  add(item: Omit<CartItem, "qty">, qty = 1) {
    write(merge([...read(), { ...item, qty }]));
  },
  setQty(key: string, qty: number) {
    if (qty < 1) return cart.remove(key);
    write(read().map((i) => (cartKey(i) === key ? { ...i, qty: Math.min(qty, 99) } : i)));
  },
  remove(key: string) {
    write(read().filter((i) => cartKey(i) !== key));
  },
  clear() {
    write([]);
  },
};

/**
 * Подтягивает из базы актуальные цены фасовок, названия и фото товаров в корзине.
 * Корзина хранит цену на момент добавления, а заказ считается по цене из базы —
 * без этого суммы в корзине и в заказе могли бы разойтись.
 * Позициям без фасовки подставляет первую фасовку товара, кофе без помола — «в зёрнах».
 * Возвращает ключи строк, у которых изменилась цена.
 */
export async function refreshCartPrices(): Promise<string[]> {
  const items = read();
  if (items.length === 0) return [];

  const ids = [...new Set(items.map((i) => i.id))];
  const [{ data: products, error: e1 }, { data: variants, error: e2 }] = await Promise.all([
    supabase().from("products").select("id, name, name_kk, name_en, image_url, grind_options").in("id", ids),
    supabase().from("product_variants").select("id, product_id, label, grams, price, sort").in("product_id", ids),
  ]);
  if (e1 || e2 || !products || !variants) return [];

  const productById = new Map(products.map((p) => [p.id as number, p]));
  const variantById = new Map(variants.map((v) => [v.id as number, v]));
  const firstVariant = (productId: number) =>
    variants
      .filter((v) => v.product_id === productId)
      .sort((a, b) => a.sort - b.sort || a.id - b.id)[0];

  const changed = new Set<string>();
  // Читаем заново: пока шёл запрос, покупатель мог изменить количество.
  const next = read().map((item) => {
    const product = productById.get(item.id);
    const variant = (item.variantId && variantById.get(item.variantId)) || firstVariant(item.id);
    if (!product || !variant) return item; // товар скрыт — оформление само скажет, что он больше не продаётся
    const grinds = (product.grind_options as Grind[] | null) ?? null;
    const grind = grinds ? (item.grind && grinds.includes(item.grind) ? item.grind : grinds[0]) : null;
    const fresh: CartItem = {
      ...item,
      variantId: variant.id,
      variantLabel: variant.label,
      grams: variant.grams,
      grind,
      price: variant.price,
      name: product.name,
      name_kk: product.name_kk,
      name_en: product.name_en,
      image_url: product.image_url,
    };
    if (variant.price !== item.price) changed.add(cartKey(fresh));
    return fresh;
  });

  const merged = merge(next);
  if (JSON.stringify(merged) !== JSON.stringify(read())) write(merged);
  return [...changed];
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function cartCount(items: CartItem[]) {
  return items.reduce((sum, i) => sum + i.qty, 0);
}
