"use server";

import { createClient } from "@/lib/supabase/server";

type Customer = {
  name: string;
  phone: string;
  email: string;
  address: string;
  comment: string;
};

type Result = { number: number } | { error: string; priceChanged?: boolean };

export async function placeOrder(
  items: { id: number; qty: number }[],
  customer: Customer,
  expectedTotal: number,
): Promise<Result> {
  const supabase = await createClient();
  const lines = Array.isArray(items) ? items.map((i) => ({ id: Number(i.id), qty: Number(i.qty) })) : [];

  // Итог, который покупатель видел в корзине, должен совпасть с суммой заказа.
  // Заказ считает база по своим ценам; если они успели измениться, не оформляем
  // молча на другую сумму, а просим проверить новый итог.
  const { data: rows } = await supabase
    .from("products")
    .select("id, price")
    .in("id", lines.map((l) => l.id));
  const priceById = new Map((rows ?? []).map((r) => [r.id as number, r.price as number]));
  if (lines.every((l) => priceById.has(l.id))) {
    const actual = lines.reduce((sum, l) => sum + priceById.get(l.id)! * l.qty, 0);
    if (actual !== Number(expectedTotal)) {
      return {
        error: "Цены изменились — проверьте новый итог и подтвердите заказ ещё раз.",
        priceChanged: true,
      };
    }
  }

  // Цены и остатки проверяет функция в базе — из браузера приходят только id и количество.
  const { data, error } = await supabase.rpc("create_order", {
    p_name: String(customer.name ?? ""),
    p_phone: String(customer.phone ?? ""),
    p_email: String(customer.email ?? ""),
    p_address: String(customer.address ?? ""),
    p_comment: String(customer.comment ?? ""),
    p_items: lines,
  });

  if (error) {
    // P0001 — наши собственные сообщения из create_order, их можно показать покупателю.
    if (error.code === "P0001") return { error: error.message };
    console.error("create_order failed", error);
    return { error: "Не удалось оформить заказ. Попробуйте ещё раз." };
  }

  return { number: Number(data) };
}
