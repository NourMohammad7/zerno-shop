import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { formatDate, formatPrice, totalsByCurrency } from "@/lib/format";
import type { Order, OrderItem, OrderStatus, Product, ProductVariant } from "@/lib/types";
import { RepeatOrder, type RepeatItem } from "./RepeatOrder";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("orders") };
}

type Row = Order & {
  order_items: (OrderItem & {
    products: Pick<Product, "id" | "slug" | "name" | "name_kk" | "name_en" | "price" | "art" | "color" | "image_url" | "stock" | "is_active"> | null;
    product_variants: Pick<ProductVariant, "id" | "label" | "grams" | "price" | "stock"> | null;
  })[];
};

// Что из заказа можно положить в корзину снова: та же фасовка и помол по текущей цене.
// Старые позиции без фасовки — товар целиком (корзина подставит первую фасовку).
function repeatLine(item: Row["order_items"][number]): (RepeatItem & { qty: number }) | null {
  const p = item.products;
  if (!p || !p.is_active) return null;
  const v = item.product_variants;
  const base = { id: p.id, slug: p.slug, name: p.name, name_kk: p.name_kk, name_en: p.name_en, art: p.art, color: p.color, image_url: p.image_url };
  if (v) {
    if (v.stock < 1) return null;
    return { ...base, variantId: v.id, variantLabel: v.label, grams: v.grams, grind: item.grind, price: v.price, stock: v.stock, qty: Math.min(item.qty, v.stock) };
  }
  if (p.stock < 1) return null;
  return { ...base, price: p.price, stock: p.stock, qty: Math.min(item.qty, p.stock) };
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-accent/10 text-accent-dark",
  confirmed: "bg-[#e8d9b5] text-[#6b5320]",
  shipped: "bg-[#d9e4ea] text-[#30505f]",
  done: "bg-leaf/15 text-leaf",
  cancelled: "bg-line text-muted",
};

// Шкала прогресса: отменённый заказ показываем отдельно.
const STEPS: OrderStatus[] = ["new", "confirmed", "shipped", "done"];

export default async function OrdersPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("orders")
    .select(
      "*, order_items(*, products(id, slug, name, name_kk, name_en, price, art, color, image_url, stock, is_active), product_variants(id, label, grams, price, stock))",
    )
    .eq("user_id", user.id) // админ видит все заказы — здесь только свои
    .order("created_at", { ascending: false });

  const orders = (data ?? []) as Row[];
  const t = await getTranslations("account");
  const to = await getTranslations("order");
  const tc = await getTranslations("common");
  const tg = await getTranslations("product.grind");
  const locale = await getLocale();

  if (orders.length === 0) {
    return (
      <div className="panel p-10 text-center">
        <p className="font-display text-2xl font-semibold">{t("noOrdersTitle")}</p>
        <p className="mt-2 text-sm text-muted">{t("noOrdersText")}</p>
        <Link href="/catalog" className="btn mt-6">{tc("goToCatalog")}</Link>
      </div>
    );
  }

  const spent = totalsByCurrency(orders.filter((o) => o.status !== "cancelled"));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:max-w-md">
        <div className="panel p-5">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{t("ordersCount")}</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">{orders.length}</p>
        </div>
        <div className="panel p-5">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{t("spent")}</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">{formatPrice(spent.KZT)}</p>
          {spent.RUB > 0 && (
            <p className="mt-1 text-xs text-muted tabular-nums">
              {t("rubNote", { amount: formatPrice(spent.RUB, "RUB") })}
            </p>
          )}
        </div>
      </div>

      {orders.map((order) => {
        const step = STEPS.indexOf(order.status);
        const repeatable = order.order_items.map(repeatLine).filter((item) => item !== null);

        return (
          <article key={order.id} className="panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold">{to("number", { number: order.number })}</h2>
                <p className="text-sm text-muted">{formatDate(order.created_at, locale)}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[order.status]}`}>
                {to(`status.${order.status}`)}
              </span>
            </div>

            {step >= 0 && (
              <ol className="mt-5 grid grid-cols-4 gap-1.5" aria-label={to("progress")}>
                {STEPS.map((s, i) => (
                  <li key={s}>
                    <span className={`block h-1.5 rounded-full ${i <= step ? "bg-leaf" : "bg-line"}`} />
                    <span className={`mt-1.5 block text-[11px] font-semibold ${i <= step ? "text-ink" : "text-muted"}`}>
                      {to(`status.${s}`)}
                    </span>
                  </li>
                ))}
              </ol>
            )}

            <ul className="mt-5 divide-y divide-line border-y border-line text-sm">
              {order.order_items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-2.5">
                  <span>
                    {/* Название и фасовка — снимок на момент покупки, по-русски (AD-8). */}
                    {item.products?.is_active ? (
                      <Link href={`/product/${item.products.slug}`} lang={locale !== "ru" ? "ru" : undefined} className="hover:text-accent">
                        {item.name}
                      </Link>
                    ) : (
                      <span lang={locale !== "ru" ? "ru" : undefined}>{item.name}</span>
                    )}{" "}
                    <span className="text-muted">× {item.qty}</span>
                    {(item.variant_label || item.grind) && (
                      <span className="block text-xs text-muted">
                        {item.variant_label && <span lang={locale !== "ru" ? "ru" : undefined}>{item.variant_label}</span>}
                        {item.variant_label && item.grind && " · "}
                        {item.grind && tg(item.grind)}
                      </span>
                    )}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {formatPrice(item.price * item.qty, order.currency)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted">
                {order.address}
              </p>
              <div className="flex items-center gap-5">
                <span className="text-lg font-bold tabular-nums">{formatPrice(order.total, order.currency)}</span>
                {repeatable.length > 0 && <RepeatOrder items={repeatable} />}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
