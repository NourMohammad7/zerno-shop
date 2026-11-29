"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ProductArt } from "@/components/ProductArt";
import { createClient } from "@/lib/supabase/client";
import { ART_KINDS, sortedVariants, type Category, type Product } from "@/lib/types";
import { saveProduct } from "../actions";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// Строка фасовки в форме: числа держим строками, пока админ печатает.
type VariantRow = { key: string; id?: number; label: string; price: string; old_price: string; stock: string };

const toRow = (v: { id?: number; label: string | null; price: number; old_price: number | null; stock: number }): VariantRow => ({
  key: v.id ? `v${v.id}` : crypto.randomUUID(),
  id: v.id,
  label: v.label ?? "",
  price: String(v.price),
  old_price: v.old_price === null ? "" : String(v.old_price),
  stock: String(v.stock),
});

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [error, action, pending] = useActionState(saveProduct, null);
  const [rows, setRows] = useState<VariantRow[]>(() => {
    const existing = product ? sortedVariants(product) : [];
    return existing.length
      ? existing.map(toRow)
      : [toRow({ label: null, price: product?.price ?? 0, old_price: product?.old_price ?? null, stock: product?.stock ?? 0 })];
  });
  const setRow = (key: string, patch: Partial<VariantRow>) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const [name, setName] = useState(product?.name ?? "");
  const [art, setArt] = useState(product?.art ?? "bag");
  const [color, setColor] = useState(product?.color ?? "#b4532a");
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Фото грузится из браузера прямо в хранилище Supabase; в форму попадает только ссылка.
  async function upload(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError("Файл больше 5 МБ");
      return;
    }
    setUploading(true);
    const supabase = createClient();
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${crypto.randomUUID()}.${extension}`;
    const { error: failure } = await supabase.storage.from("products").upload(path, file);
    setUploading(false);
    if (failure) {
      setUploadError("Не удалось загрузить фото. Подойдут JPG, PNG, WebP или AVIF до 5 МБ.");
      return;
    }
    setImageUrl(supabase.storage.from("products").getPublicUrl(path).data.publicUrl);
  }

  return (
    <form action={action} className="mt-6 grid gap-6 xl:grid-cols-[1fr_300px]">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="image_url" value={imageUrl} />

      <div className="panel grid gap-5 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">Название</label>
          <input
            id="name"
            name="name"
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="subtitle">Короткое описание</label>
          <input
            id="subtitle"
            name="subtitle"
            maxLength={200}
            defaultValue={product?.subtitle}
            placeholder="Карамель, красное яблоко"
            className="input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="description">Описание</label>
          <textarea
            id="description"
            name="description"
            rows={5}
            maxLength={5000}
            defaultValue={product?.description}
            className="input"
          />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="label">Фасовки и цены, ₸</legend>
          <p className="mb-3 text-xs text-muted">
            У каждой фасовки своя цена и остаток. На сайте у товара будет цена «от» самой дешёвой.
            Если фасовка одна, подпись можно не заполнять.
          </p>
          <input
            type="hidden"
            name="variants"
            value={JSON.stringify(rows.map((r) => ({ id: r.id, label: r.label, price: r.price, old_price: r.old_price, stock: r.stock })))}
          />
          <div className="space-y-2">
            <div className="hidden grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 text-xs font-semibold text-muted sm:grid">
              <span>Фасовка</span><span>Цена</span><span>Старая цена</span><span>Остаток, шт.</span><span className="w-9" />
            </div>
            {rows.map((row, i) => (
              <div key={row.key} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
                <input aria-label={`Фасовка ${i + 1}`} value={row.label} onChange={(e) => setRow(row.key, { label: e.target.value })} placeholder="250 г" maxLength={40} className="input" />
                <input aria-label={`Цена ${i + 1}`} value={row.price} onChange={(e) => setRow(row.key, { price: e.target.value })} type="number" min={0} step={100} required className="input" />
                <input aria-label={`Старая цена ${i + 1}`} value={row.old_price} onChange={(e) => setRow(row.key, { old_price: e.target.value })} type="number" min={0} step={100} placeholder="скидка" className="input" />
                <input aria-label={`Остаток ${i + 1}`} value={row.stock} onChange={(e) => setRow(row.key, { stock: e.target.value })} type="number" min={0} step={1} required className="input" />
                <button
                  type="button"
                  aria-label={`Удалить фасовку ${i + 1}`}
                  disabled={rows.length === 1}
                  onClick={() => setRows((list) => list.filter((r) => r.key !== row.key))}
                  className="h-[42px] w-9 cursor-pointer rounded-xl text-lg text-muted hover:text-accent disabled:cursor-default disabled:opacity-30"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setRows((list) => [...list, toRow({ label: null, price: 0, old_price: null, stock: 0 })])}
            className="mt-3 cursor-pointer text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            + Добавить фасовку
          </button>
        </fieldset>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" name="grinds" defaultChecked={Boolean(product?.grind_options)} className="h-4 w-4 accent-ink" />
          Выбор помола (в зёрнах, эспрессо, фильтр, турка) — для кофе
        </label>
        <div>
          <label className="label" htmlFor="category_id">Категория</label>
          <select id="category_id" name="category_id" defaultValue={product?.category_id ?? ""} className="input">
            <option value="">Без категории</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="slug">Адрес страницы</label>
          <input
            id="slug"
            name="slug"
            maxLength={100}
            defaultValue={product?.slug}
            placeholder="Заполнится из названия"
            className="input"
          />
        </div>
        <div className="flex flex-wrap gap-6 text-sm font-semibold sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="h-4 w-4 accent-ink" />
            Показывать на сайте
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" name="is_featured" defaultChecked={product?.is_featured ?? false} className="h-4 w-4 accent-ink" />
            В «Выборе недели» на главной
          </label>
        </div>
      </div>

      <div className="space-y-6">
        <div className="panel space-y-4 p-6">
          <ProductArt art={art} color={color} imageUrl={imageUrl || null} name={name || "Товар"} />

          <div>
            <label className="label" htmlFor="image">Фото</label>
            <input
              id="image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={uploading}
              onChange={(event) => upload(event.target.files?.[0])}
              className="block w-full text-xs file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-paper"
            />
            {uploading && <p className="mt-2 text-xs text-muted">Загружаем…</p>}
            {uploadError && <p role="alert" className="mt-2 text-xs font-semibold text-accent-dark">{uploadError}</p>}
            {imageUrl && (
              <button
                type="button"
                onClick={() => setImageUrl("")}
                className="mt-2 cursor-pointer text-xs font-semibold text-muted underline underline-offset-4 hover:text-accent"
              >
                Убрать фото
              </button>
            )}
          </div>

          <p className="text-xs text-muted">Без фото на сайте показывается иллюстрация:</p>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <select
              name="art"
              aria-label="Иллюстрация"
              value={art}
              onChange={(event) => setArt(event.target.value)}
              className="input"
            >
              {ART_KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>{kind.label}</option>
              ))}
            </select>
            <input
              type="color"
              name="color"
              aria-label="Цвет"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="h-[42px] w-14 cursor-pointer rounded-xl border border-line bg-white p-1"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button className="btn flex-1" disabled={pending || uploading}>
            {pending ? "Сохраняем…" : "Сохранить"}
          </button>
          <Link href="/admin/products" className="btn-outline">Отмена</Link>
        </div>
      </div>
    </form>
  );
}
