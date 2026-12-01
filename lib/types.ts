export type Category = {
  id: number;
  slug: string;
  name: string;
  name_kk?: string | null;
  name_en?: string | null;
  sort: number;
};

/** Переводы каталога (AD-5): пусто — показывается русский текст. */
export type ProductTranslations = {
  name_kk?: string | null;
  name_en?: string | null;
  subtitle_kk?: string | null;
  subtitle_en?: string | null;
  description_kk?: string | null;
  description_en?: string | null;
};

export type Product = ProductTranslations & {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  old_price: number | null;
  category_id: number | null;
  stock: number;
  is_active: boolean;
  is_featured: boolean;
  art: string;
  color: string;
  image_url: string | null;
  created_at: string;
  /** Варианты помола (только у кофе); первый — по умолчанию. */
  grind_options: Grind[] | null;
  /** Сколько фасовок; price/old_price/stock товара считает база из вариантов. */
  variants_count: number;
  /** Дополнительные фото к основному (image_url), до 8. */
  gallery: string[];
  /** Флажок «Новинка» из админки. */
  is_new: boolean;
  categories?: { slug: string; name: string; name_kk?: string | null; name_en?: string | null } | null;
  product_variants?: ProductVariant[];
};

/** Фасовка товара: у каждой своя цена, старая цена и остаток. */
export type ProductVariant = {
  id: number;
  product_id: number;
  label: string | null;
  grams: number | null;
  price: number;
  old_price: number | null;
  stock: number;
  sort: number;
};

export type Grind = "beans" | "espresso" | "filter" | "turka";

export const GRINDS: { value: Grind; label: string }[] = [
  { value: "beans", label: "В зёрнах" },
  { value: "espresso", label: "Эспрессо" },
  { value: "filter", label: "Фильтр" },
  { value: "turka", label: "Турка" },
];

/** Варианты товара по порядку (фасовки идут от меньшей к большей). */
export function sortedVariants(product: Pick<Product, "product_variants">) {
  return [...(product.product_variants ?? [])].sort((a, b) => a.sort - b.sort || a.id - b.id);
}

export type OrderStatus = "new" | "confirmed" | "shipped" | "done" | "cancelled";

// Валюта суммы заказа. Новые заказы — KZT; RUB — заказы, оформленные до перехода на тенге.
export type Currency = "KZT" | "RUB";

export type Order = {
  id: string;
  number: number;
  customer_name: string;
  phone: string;
  email: string | null;
  address: string;
  comment: string | null;
  total: number;
  currency: Currency;
  status: OrderStatus;
  created_at: string;
};

export type OrderItem = {
  id: number;
  order_id: string;
  product_id: number | null;
  /** Фасовка и помол на момент покупки; у старых заказов (№ 1003) — null. */
  variant_id: number | null;
  variant_label: string | null;
  grind: Grind | null;
  name: string;
  price: number;
  qty: number;
};

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "new", label: "Новый" },
  { value: "confirmed", label: "Подтверждён" },
  { value: "shipped", label: "Отправлен" },
  { value: "done", label: "Выполнен" },
  { value: "cancelled", label: "Отменён" },
];

export const ART_KINDS: { value: string; label: string }[] = [
  { value: "bag", label: "Пачка кофе" },
  { value: "tin", label: "Банка чая" },
  { value: "dripper", label: "Воронка" },
  { value: "kettle", label: "Чайник" },
  { value: "grinder", label: "Кофемолка" },
  { value: "cup", label: "Чашка" },
];

export type Profile = {
  id: string;
  full_name: string;
  phone: string;
  address: string;
  created_at: string;
};
