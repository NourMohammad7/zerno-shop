"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { ART_KINDS, ORDER_STATUSES } from "@/lib/types";

// Права проверяются дважды: здесь и политиками RLS в базе.

// «250 г» → 250, «1 кг» → 1000, «1,5 кг» → 1500; для «1 шт.» и пустой подписи — null.
// Без \b: в JavaScript граница слова понимает только латиницу, после «г» она не находится.
function gramsOf(label: string | null) {
  const m = label?.replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(кг|г)(?![а-яё])/i);
  if (!m) return null;
  return Math.round(Number(m[1]) * (m[2].toLowerCase() === "кг" ? 1000 : 1));
}

export async function signOut() {
  const { supabase } = await requireAdmin();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/**
 * Переводы каталога (AD-11): пустое поле сохраняется как null — на сайте
 * тогда показывается русский текст. Поле, которого нет в форме (например,
 * форма открыта в старой вкладке), не трогаем, чтобы не стереть перевод.
 */
function translations(form: FormData, limits: Record<string, number>) {
  const out: Record<string, string | null> = {};
  for (const [field, max] of Object.entries(limits)) {
    if (!form.has(field)) continue;
    out[field] = String(form.get(field) ?? "").trim().slice(0, max) || null;
  }
  return out;
}

export async function saveProduct(_prev: string | null, form: FormData): Promise<string | null> {
  const { supabase } = await requireAdmin();

  const id = Number(form.get("id")) || null;
  const name = String(form.get("name") ?? "").trim();
  if (!name) return "Укажите название";

  const slug = slugify(String(form.get("slug") ?? "").trim() || name);
  if (!slug) return "Укажите адрес товара латиницей";

  // Фасовки: у каждой своя цена, старая цена и остаток.
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("variants") ?? "[]"));
  } catch {
    return "Не удалось прочитать фасовки";
  }
  if (!Array.isArray(raw) || raw.length === 0) return "Добавьте хотя бы одну фасовку";
  if (raw.length > 10) return "Не больше 10 фасовок";
  const variants: { id: number | null; label: string | null; price: number; old_price: number | null; stock: number }[] = [];
  for (const [i, r] of raw.entries()) {
    const n = i + 1;
    const label = String(r?.label ?? "").trim().slice(0, 40) || null;
    const price = Number(r?.price);
    const oldRaw = String(r?.old_price ?? "").trim();
    const oldPrice = oldRaw ? Number(oldRaw) : null;
    const stock = Number(r?.stock);
    if (!Number.isInteger(price) || price < 0) return `Фасовка ${n}: цена — целое число тенге`;
    if (oldPrice !== null && (!Number.isInteger(oldPrice) || oldPrice < 0)) return `Фасовка ${n}: старая цена — целое число тенге`;
    if (!Number.isInteger(stock) || stock < 0) return `Фасовка ${n}: остаток — целое неотрицательное число`;
    if (raw.length > 1 && !label) return `Фасовка ${n}: укажите подпись, например «250 г»`;
    variants.push({ id: Number(r?.id) || null, label, price, old_price: oldPrice, stock });
  }
  const labels = variants.map((v) => v.label ?? "");
  if (new Set(labels).size !== labels.length) return "Подписи фасовок не должны повторяться";

  const imageUrl = String(form.get("image_url") ?? "").trim();
  if (imageUrl && !imageUrl.startsWith("https://")) return "Ссылка на фото должна начинаться с https://";

  let gallery: string[] = [];
  try {
    const parsed = JSON.parse(String(form.get("gallery") ?? "[]"));
    gallery = Array.isArray(parsed) ? parsed.map((s) => String(s).trim()).filter(Boolean) : [];
  } catch {
    return "Не удалось прочитать галерею";
  }
  if (gallery.length > 8) return "В галерее не больше 8 фото";
  if (gallery.some((s) => !/^https:\/\/\S+$/.test(s))) return "Ссылки на фото галереи должны начинаться с https://";

  const color = String(form.get("color") ?? "");
  const art = String(form.get("art") ?? "");

  const row = {
    name,
    slug,
    subtitle: String(form.get("subtitle") ?? "").trim(),
    description: String(form.get("description") ?? "").trim(),
    grind_options: form.get("grinds") === "on" ? ["beans", "espresso", "filter", "turka"] : null,
    category_id: Number(form.get("category_id")) || null,
    is_active: form.get("is_active") === "on",
    is_featured: form.get("is_featured") === "on",
    is_new: form.get("is_new") === "on",
    gallery,
    art: ART_KINDS.some((k) => k.value === art) ? art : "bag",
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#b4532a",
    image_url: imageUrl || null,
    ...translations(form, {
      name_kk: 120,
      name_en: 120,
      subtitle_kk: 200,
      subtitle_en: 200,
      description_kk: 5000,
      description_en: 5000,
    }),
  };

  // Цена «от», старая цена и остаток товара база считает из фасовок сама (триггер);
  // при создании ставим их сразу, потому что колонка цены обязательна.
  const cheapest = [...variants].sort((a, b) => a.price - b.price)[0];
  const saved = id
    ? await supabase.from("products").update(row).eq("id", id).select("id").single()
    : await supabase
        .from("products")
        .insert({ ...row, price: cheapest.price, old_price: cheapest.old_price, stock: 0 })
        .select("id")
        .single();

  if (saved.error) {
    if (saved.error.code === "23505") return "Товар с таким адресом уже есть — измените адрес";
    console.error("saveProduct failed", saved.error);
    return "Не удалось сохранить товар";
  }
  const productId = saved.data.id as number;

  // Синхронизируем фасовки: удалённые — удаляем (в старых заказах останется снимок),
  // существующие — обновляем, новые — добавляем.
  const { data: current } = await supabase.from("product_variants").select("id").eq("product_id", productId);
  const keep = new Set(variants.map((v) => v.id).filter(Boolean));
  const toDelete = (current ?? []).map((v) => v.id as number).filter((vid) => !keep.has(vid));
  if (toDelete.length) {
    const { error } = await supabase.from("product_variants").delete().in("id", toDelete);
    if (error) return "Не удалось удалить фасовку";
  }
  for (const [sort, v] of variants.entries()) {
    const fields = { label: v.label, grams: gramsOf(v.label), price: v.price, old_price: v.old_price, stock: v.stock, sort };
    const { error } = v.id
      ? await supabase.from("product_variants").update(fields).eq("id", v.id).eq("product_id", productId)
      : await supabase.from("product_variants").insert({ ...fields, product_id: productId });
    if (error) {
      console.error("saveProduct variant failed", error);
      return error.code === "23505" ? "Подписи фасовок не должны повторяться" : "Не удалось сохранить фасовки";
    }
  }

  redirect("/admin/products");
}

export async function toggleProduct(form: FormData) {
  const { supabase } = await requireAdmin();
  await supabase
    .from("products")
    .update({ is_active: form.get("active") === "true" })
    .eq("id", Number(form.get("id")));
  revalidatePath("/admin/products");
}

export async function deleteProduct(form: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("products").delete().eq("id", Number(form.get("id")));
  revalidatePath("/admin/products");
}

export async function setOrderStatus(form: FormData) {
  const { supabase } = await requireAdmin();
  const status = String(form.get("status"));
  if (!ORDER_STATUSES.some((s) => s.value === status)) return;
  await supabase.from("orders").update({ status }).eq("id", String(form.get("id")));
  revalidatePath("/admin", "layout");
}

export async function addCategory(_prev: string | null, form: FormData): Promise<string | null> {
  const { supabase } = await requireAdmin();

  const name = String(form.get("name") ?? "").trim();
  if (!name) return "Укажите название";
  const slug = slugify(String(form.get("slug") ?? "").trim() || name);
  if (!slug) return "Укажите адрес латиницей";

  const { error } = await supabase
    .from("categories")
    .insert({ name, slug, sort: Number(form.get("sort")) || 0, ...translations(form, { name_kk: 80, name_en: 80 }) });

  if (error) {
    return error.code === "23505" ? "Категория с таким адресом уже есть" : "Не удалось добавить категорию";
  }
  revalidatePath("/admin/categories");
  return null;
}

export async function deleteCategory(form: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("categories").delete().eq("id", Number(form.get("id")));
  revalidatePath("/admin/categories");
}
