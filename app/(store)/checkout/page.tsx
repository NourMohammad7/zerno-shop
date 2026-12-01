"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cart, cartKey, cartTotal, refreshCartPrices, useCart } from "@/lib/cart";
import { formatPrice, variantText } from "@/lib/format";
import { supabase, useSession } from "@/lib/session";
import type { Profile } from "@/lib/types";
import { placeOrder } from "./actions";

export default function CheckoutPage() {
  const items = useCart();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const { ready, user } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  // Строки, у которых поменялась цена, — показываем пометку «Цена обновлена».
  const [updated, setUpdated] = useState<Set<string>>(new Set());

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
        <h1 className="font-display text-4xl font-bold">Нечего оформлять</h1>
        <p className="mt-3 text-muted">Сначала добавьте товары в корзину.</p>
        <Link href="/catalog" className="btn mt-8">Перейти в каталог</Link>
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
        setError("Цены изменились — проверьте новый итог и подтвердите заказ ещё раз.");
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
      <h1 className="font-display text-4xl font-bold md:text-5xl">Оформление заказа</h1>
      {ready && !user && (
        <p className="mt-4 text-sm text-muted">
          <Link href="/login?next=/checkout" className="font-semibold text-accent underline-offset-4 hover:underline">
            Войдите
          </Link>
          , чтобы заказ сохранился в личном кабинете, а данные подставились сами. Или оформите как гость.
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
            <label className="label" htmlFor="name">Имя</label>
            <input id="name" name="name" defaultValue={prefill.name} required maxLength={120} autoComplete="name" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Телефон</label>
            <input id="phone" name="phone" defaultValue={prefill.phone} type="tel" required minLength={3} maxLength={40} autoComplete="tel" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="email">Почта (необязательно)</label>
            <input id="email" name="email" defaultValue={prefill.email} type="email" maxLength={200} autoComplete="email" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="address">Адрес доставки</label>
            <input id="address" name="address" defaultValue={prefill.address} required maxLength={500} autoComplete="street-address" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="comment">Комментарий (необязательно)</label>
            <textarea id="comment" name="comment" rows={3} maxLength={1000} className="input" />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark sm:col-span-2">
              {error}
            </p>
          )}

          <div className="sm:col-span-2">
            <button className="btn" disabled={pending}>
              {pending ? "Оформляем…" : "Подтвердить заказ"}
            </button>
            <p className="mt-3 text-sm text-muted">
              Оплата при получении. Мы позвоним, чтобы подтвердить заказ и время доставки.
            </p>
          </div>
        </form>

        <aside className="panel h-fit p-6">
          <h2 className="font-display text-xl font-semibold">Ваш заказ</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((item) => (
              <li key={cartKey(item)} className="flex justify-between gap-4">
                <span>
                  {item.name} <span className="text-muted">× {item.qty}</span>
                  {variantText(item.variantLabel, item.grind) && (
                    <span className="block text-xs text-muted">{variantText(item.variantLabel, item.grind)}</span>
                  )}
                  {updated.has(cartKey(item)) && (
                    <span className="mt-1 block w-fit rounded-full bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent-dark">
                      Цена обновлена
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
            <span className="text-muted">Итого</span>
            <span className="text-2xl font-bold tabular-nums">{formatPrice(cartTotal(items))}</span>
          </div>
          <Link href="/cart" className="mt-4 block text-sm font-semibold text-muted hover:text-ink">
            Изменить корзину
          </Link>
        </aside>
      </div>
    </div>
  );
}
