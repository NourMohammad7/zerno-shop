"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { langAttr, localized } from "@/lib/i18n/localized";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cart, cartKey, cartTotal, refreshCartPrices, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { joinVariant, weightText } from "@/lib/i18n/variant";
import { supabase, useSession } from "@/lib/session";
import type { Profile } from "@/lib/types";
import { placeOrder, type OrderError } from "./actions";

export default function CheckoutPage() {
  const items = useCart();
  const router = useRouter();
  // Ключ ошибки, а не текст: сообщение переводится и после смены языка (AD-9).
  const [error, setError] = useState<OrderError | null>(null);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const { ready, user } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  // Строки, у которых поменялась цена, — показываем пометку «Цена обновлена».
  const [updated, setUpdated] = useState<Set<string>>(new Set());
  const t = useTranslations("checkout");
  const tc = useTranslations("common");
  const tCart = useTranslations("cart");
  const te = useTranslations("errors");
  const tw = useTranslations("common.weight");
  const tg = useTranslations("product.grind");
  const locale = useLocale();
  const detailOf = (item: (typeof items)[number]) =>
    joinVariant(weightText(item.grams, item.variantLabel, tw), item.grind ? tg(item.grind) : null);

  const markUpdated = (ids: string[]) => {
    if (ids.length) setUpdated((prev) => new Set([...prev, ...ids]));
  };

  // Актуальные цены при открытии страницы.
  useEffect(() => {
    refreshCartPrices().then((ids) => {
      if (ids.length) setUpdated((prev) => new Set([...prev, ...ids]));
    });
  }, []);

  // Вошедшему покупателю подставляем данные из профиля.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    supabase()
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setProfile(data as Profile | null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const prefill = {
    name: profile?.full_name || String(user?.user_metadata?.full_name ?? ""),
    phone: profile?.phone ?? "",
    email: user?.email ?? "",
    address: profile?.address ?? "",
  };

  if (items.length === 0 && !done) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-24 text-center">
        <h1 className="font-display text-4xl font-bold">{t("nothingTitle")}</h1>
        <p className="mt-3 text-muted">{t("nothingText")}</p>
        <Link href="/catalog" className="btn mt-8">{tc("goToCatalog")}</Link>
      </div>
    );
  }

  function submit(form: FormData) {
    setError(null);
    startTransition(async () => {
      // Ещё раз сверяем цены прямо перед оформлением: если поменялись —
      // показываем новый итог и просим подтвердить заказ ещё раз.
      const changed = await refreshCartPrices();
      if (changed.length) {
        markUpdated(changed);
        setError({ key: "priceChanged" });
        return;
      }

      const result = await placeOrder(
        items.map((i) => ({ id: i.id, variant_id: i.variantId ?? null, qty: i.qty, grind: i.grind ?? null })),
        {
          name: String(form.get("name") ?? ""),
          phone: String(form.get("phone") ?? ""),
          email: String(form.get("email") ?? ""),
          address: String(form.get("address") ?? ""),
          comment: String(form.get("comment") ?? ""),
        },
        cartTotal(items),
      );
      if ("error" in result) {
        if (result.priceChanged) markUpdated(await refreshCartPrices());
        setError(result.error);
        return;
      }
      setDone(true);
      cart.clear();
      router.push(`/order/${result.number}`);
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <h1 className="font-display text-4xl font-bold md:text-5xl">{t("title")}</h1>
      {ready && !user && (
        <p className="mt-4 text-sm text-muted">
          {t.rich("signInHint", {
            link: (chunks) => (
              <Link href="/login?next=/checkout" className="font-semibold text-accent underline-offset-4 hover:underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        {/* key пересоздаёт форму, когда профиль загрузился, чтобы подставились значения. */}
        <form
          key={profile ? "profile" : user ? "user" : "guest"}
          onSubmit={(e) => {
            // onSubmit вместо action: React не очищает форму, и введённое остаётся после ошибки.
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
          className="grid gap-5 sm:grid-cols-2"
        >
          <div>
            <label className="label" htmlFor="name">{t("name")}</label>
            <input id="name" name="name" defaultValue={prefill.name} required maxLength={120} autoComplete="name" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">{t("phone")}</label>
            <input id="phone" name="phone" defaultValue={prefill.phone} type="tel" required minLength={3} maxLength={40} autoComplete="tel" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="email">{t("emailOptional")}</label>
            <input id="email" name="email" defaultValue={prefill.email} type="email" maxLength={200} autoComplete="email" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="address">{t("address")}</label>
            <input id="address" name="address" defaultValue={prefill.address} required maxLength={500} autoComplete="street-address" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="comment">{t("commentOptional")}</label>
            <textarea id="comment" name="comment" rows={3} maxLength={1000} className="input" />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark sm:col-span-2">
              {te(error.key, error.params)}
            </p>
          )}

          <div className="sm:col-span-2">
            <button className="btn" disabled={pending}>
              {pending ? t("submitting") : t("submit")}
            </button>
            <p className="mt-3 text-sm text-muted">
              {t("payNote")}
            </p>
          </div>
        </form>

        <aside className="panel h-fit p-6">
          <h2 className="font-display text-xl font-semibold">{t("yourOrder")}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((item) => (
              <li key={cartKey(item)} className="flex justify-between gap-4">
                <span>
                  <span lang={langAttr(localized(item, "name", locale).lang, locale)}>{localized(item, "name", locale).text}</span>{" "}
                  <span className="text-muted">× {item.qty}</span>
                  {detailOf(item) && <span className="block text-xs text-muted">{detailOf(item)}</span>}
                  {updated.has(cartKey(item)) && (
                    <span className="mt-1 block w-fit rounded-full bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent-dark">
                      {tCart("priceUpdated")}
                    </span>
                  )}
                </span>
                <span className="font-semibold whitespace-nowrap tabular-nums">
                  {formatPrice(item.price * item.qty)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-muted">{t("total")}</span>
            <span className="text-2xl font-bold tabular-nums">{formatPrice(cartTotal(items))}</span>
          </div>
          <Link href="/cart" className="mt-4 block text-sm font-semibold text-muted hover:text-ink">
            {t("editCart")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
