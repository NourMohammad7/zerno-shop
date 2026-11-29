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
      return {
        error: "Цены изменились — проверьте новый итог и подтвердите заказ ещё раз.",
        priceChanged: true,
      };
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
    // P0001 — наши собственные сообщения из create_order, их можно показать покупателю.
    if (error.code === "P0001") return { error: error.message };
    console.error("create_order failed", error);
    return { error: "Не удалось оформить заказ. Попробуйте ещё раз." };
  }

  return { number: Number(data) };
}
