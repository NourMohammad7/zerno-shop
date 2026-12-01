import { GRINDS, ORDER_STATUSES, type Currency, type Grind, type OrderStatus } from "./types";

// ru-RU разделяет тысячи неразрывным пробелом: 6 500.
const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

const SIGN: Record<Currency, string> = { KZT: "₸", RUB: "₽" };

// Цены магазина — в тенге. RUB остался только у заказов, оформленных до перехода.
// Между числом и знаком — неразрывный пробел, чтобы «₸» не уезжал на новую строку.
export function formatPrice(value: number, currency: Currency = "KZT") {
  return `${number.format(value)} ${SIGN[currency] ?? SIGN.KZT}`;
}

export function grindLabel(grind: Grind | null | undefined) {
  return GRINDS.find((g) => g.value === grind)?.label ?? null;
}

/** «1 кг · Эспрессо» — фасовка и помол позиции; пусто, если их нет (старые заказы). */
export function variantText(label: string | null | undefined, grind: Grind | null | undefined) {
  return [label, grindLabel(grind)].filter(Boolean).join(" · ");
}

// Складывает суммы заказов отдельно по валютам: тенге и рубли не смешиваются.
export function totalsByCurrency(orders: { total: number; currency?: Currency | null }[]) {
  const totals: Record<Currency, number> = { KZT: 0, RUB: 0 };
  for (const order of orders) totals[order.currency ?? "KZT"] += order.total;
  return totals;
}

// Тег Intl для языка сайта; часовой пояс пока прежний (AD-7).
const DATE_LOCALE: Record<string, string> = { ru: "ru-RU", kk: "kk-KZ", en: "en-GB" };

/** Админка вызывает без языка — по-русски. */
export function formatDate(value: string, locale = "ru") {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale] ?? "ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  }).format(new Date(value));
}

export function statusLabel(status: OrderStatus) {
  return ORDER_STATUSES.find((s) => s.value === status)?.label ?? status;
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function slugify(value: string) {
  return value
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}
