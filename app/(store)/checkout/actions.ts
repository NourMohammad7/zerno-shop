"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { localized } from "@/lib/i18n/localized";
import { weightText } from "@/lib/i18n/variant";
import { createClient } from "@/lib/supabase/server";
import { parseOrderError, type OrderErrorKey } from "./errors";

type Customer = {
  name: string;
  phone: string;
  email: string;
  address: string;
  comment: string;
};

// Ошибка — ключ errors.* с параметрами; клиент переводит её сам (AD-9).
export type OrderError = { key: OrderErrorKey; params?: Record<string, string | number> };

type Result = { number: number } | { error: OrderError; priceChanged?: boolean };

type Line = { id: number; variant_id: number | null; qty: number; grind: string | null };

export async function placeOrder(items: Line[], customer: Customer, expectedTotal: number): Promise<Result> {
  const supabase = await createClient();
  const lines: Line[] = Array.isArray(items)
    ? items.map((i) => ({
        id: Number(i.id),
        variant_id: i.variant_id ? Number(i.variant_id) : null,
        qty: Number(i.qty),
        grind: i.grind ? String(i.grind) : null,
      }))
    : [];

  // Итог, который покупатель видел в корзине, должен совпасть с суммой заказа.
  // Заказ считает база по ценам фасовок; если они успели измениться, не оформляем
  // молча на другую сумму, а просим проверить новый итог.
  const variantIds = lines.map((l) => l.variant_id).filter((id): id is number => id !== null);
  const { data: rows } = await supabase.from("product_variants").select("id, price").in("id", variantIds);
  const priceById = new Map((rows ?? []).map((r) => [r.id as number, r.price as number]));
  if (lines.every((l) => l.variant_id !== null && priceById.has(l.variant_id))) {
    const actual = lines.reduce((sum, l) => sum + priceById.get(l.variant_id!)! * l.qty, 0);
    if (actual !== Number(expectedTotal)) {
      return { error: { key: "priceChanged" }, priceChanged: true };
    }
  }

  // Цены и остатки проверяет функция в базе — из браузера приходят только
  // фасовка (или товар), количество и помол.
  const { data, error } = await supabase.rpc("create_order", {
    p_name: String(customer.name ?? ""),
    p_phone: String(customer.phone ?? ""),
    p_email: String(customer.email ?? ""),
    p_address: String(customer.address ?? ""),
    p_comment: String(customer.comment ?? ""),
    p_items: lines,
  });

  if (error) {
    // P0001 — наши собственные сообщения из create_order; переводим их по коду.
    if (error.code !== "P0001") {
      console.error("create_order failed", error);
      return { error: { key: "orderFailed" } };
    }
    const parsed = parseOrderError(error);
    if (parsed.key !== "stockLow") return { error: { key: parsed.key } };
    return {
      error: { key: "stockLow", params: { name: await stockName(parsed.ruName, lines), stock: parsed.stock } },
    };
  }

  return { number: Number(data) };
}

/**
 * База называет товар по-русски: «Кения АА, 1 кг». Находим его среди позиций
 * заказа и показываем название и вес на языке покупателя; не нашли — как есть.
 */
async function stockName(ruName: string, lines: Line[]) {
  const locale = await getLocale();
  if (locale === "ru") return ruName;
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("name, name_kk, name_en, product_variants(label, grams)")
    .in("id", [...new Set(lines.map((l) => l.id))]);
  const tw = await getTranslations("common.weight");
  for (const p of data ?? []) {
    const label = ruName === p.name ? null : ruName.startsWith(`${p.name}, `) ? ruName.slice(p.name.length + 2) : undefined;
    if (label === undefined) continue;
    const name = localized(p, "name", locale).text;
    if (label === null) return name;
    const variant = (p.product_variants ?? []).find((v) => v.label === label);
    return `${name}, ${variant ? weightText(variant.grams, variant.label, tw) : label}`;
  }
  return ruName;
}
