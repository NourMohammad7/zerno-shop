import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLocale } from "../lib/i18n/locales.ts";
import { mergeMessages } from "../lib/i18n/messages.ts";

test("mergeMessages keeps base value for a nested key missing from over", () => {
  const base = { cart: { title: "Корзина", empty: "Пусто" }, common: { siteName: "Зерно" } };
  const over = { cart: { title: "Себет" } };
  const merged = mergeMessages(base, over);
  assert.equal(merged.cart.empty, "Пусто");
  assert.equal(merged.common.siteName, "Зерно");
});

test("mergeMessages lets over values win", () => {
  const merged = mergeMessages({ cart: { title: "Корзина" } }, { cart: { title: "Себет" } });
  assert.equal(merged.cart.title, "Себет");
});

test("mergeMessages does not mutate base", () => {
  const base = { cart: { title: "Корзина" } };
  mergeMessages(base, { cart: { title: "Себет" } });
  assert.equal(base.cart.title, "Корзина");
});

test("resolveLocale falls back to ru for invalid values", () => {
  for (const raw of [undefined, "xx", "KK", "", null, 1]) assert.equal(resolveLocale(raw), "ru");
});

test("resolveLocale keeps valid locales", () => {
  for (const raw of ["ru", "kk", "en"]) assert.equal(resolveLocale(raw), raw);
});
