// Ошибки create_order → ключи errors.* (AD-9). Функция в базе не менялась и
// по-прежнему отвечает русским текстом (код P0001), поэтому код ошибки берём
// из DETAIL, если он когда-нибудь появится, а иначе — по тексту сообщения.
// Неизвестное сообщение — общая ошибка; русский текст из базы на сайт не попадает.

export type OrderErrorKey =
  | "customerRequired"
  | "cartEmpty"
  | "cartTooLarge"
  | "qtyInvalid"
  | "productUnavailable"
  | "grindInvalid"
  | "stockLow"
  | "orderFailed"
  | "priceChanged";

const BY_DETAIL: Record<string, OrderErrorKey> = {
  customer_required: "customerRequired",
  cart_empty: "cartEmpty",
  cart_too_large: "cartTooLarge",
  qty_invalid: "qtyInvalid",
  product_unavailable: "productUnavailable",
  grind_invalid: "grindInvalid",
  stock_low: "stockLow",
};

const BY_MESSAGE: Record<string, OrderErrorKey> = {
  "Укажите имя, телефон и адрес доставки": "customerRequired",
  "Корзина пуста": "cartEmpty",
  "Слишком много позиций в заказе": "cartTooLarge",
  "Некорректное количество товара": "qtyInvalid",
  "Один из товаров больше не продаётся. Обновите корзину": "productUnavailable",
  "Неизвестный вариант помола": "grindInvalid",
};

/** «Товара «Кения АА, 1 кг» осталось только 3 шт.» */
const STOCK_LOW = /^Товара «(.+)» осталось только (\d+) шт\.$/;

export type ParsedOrderError =
  | { key: Exclude<OrderErrorKey, "stockLow"> }
  | { key: "stockLow"; ruName: string; stock: number };

export function parseOrderError(error: { message?: string; details?: string | null }): ParsedOrderError {
  const message = String(error.message ?? "").trim();
  const stock = STOCK_LOW.exec(message);
  if (stock) return { key: "stockLow", ruName: stock[1], stock: Number(stock[2]) };

  const byDetail = error.details ? BY_DETAIL[error.details] : undefined;
  if (byDetail && byDetail !== "stockLow") return { key: byDetail };

  const byMessage = BY_MESSAGE[message];
  return byMessage && byMessage !== "stockLow" ? { key: byMessage } : { key: "orderFailed" };
}
