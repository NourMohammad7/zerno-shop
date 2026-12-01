// Собирает все казахские строки сайта в docs/kk-review.csv для вычитки (AD-16).
// Формат: UTF-8 с BOM (Excel покажет ә қ ң), разделитель «;», каждое поле в кавычках,
// колонки id;Где;Русский;Қазақша;Замечание.
// Строки: ключи messages, подписи языка из lib/i18n/locales.ts, тексты каталога
// (<таблица>.<slug>.<поле>), прочитанные анонимным ключом — только активные товары.
// --all — без фильтра is_active (видно только с правами админа:
// передайте его токен в ZERNO_ACCESS_TOKEN).
//
// npm run i18n:kk-review [-- --all]

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const all = process.argv.includes("--all");

const WHERE = {
  common: "Общее",
  meta: "Заголовок вкладки",
  header: "Шапка",
  nav: "Меню",
  search: "Поиск",
  home: "Главная",
  catalog: "Каталог",
  product: "Товар",
  cart: "Корзина",
  checkout: "Оформление заказа",
  auth: "Вход и регистрация",
  account: "Личный кабинет",
  order: "Заказ",
  footer: "Футер",
  errors: "Сообщение об ошибке",
  video: "Видео-тур",
  language: "Переключатель языка",
};
const FIELD = { name: "название", subtitle: "короткое описание", description: "описание" };

const readJson = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

function leaves(node, prefix = "", out = []) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") leaves(value, path, out);
    else out.push([path, String(value)]);
  }
  return out;
}

function get(node, path) {
  return path.split(".").reduce((n, k) => (n && typeof n === "object" ? n[k] : undefined), node);
}

function env() {
  const vars = { ...process.env };
  try {
    for (const line of readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m && !(m[1] in vars)) vars[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
    }
  } catch {
    // .env.local нет — берём только переменные окружения
  }
  return vars;
}

async function rest(vars, path) {
  const url = vars.NEXT_PUBLIC_SUPABASE_URL?.replace(/^﻿/, "").trim();
  const key = vars.NEXT_PUBLIC_SUPABASE_ANON_KEY?.replace(/^﻿/, "").trim();
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY не заданы");
  const res = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${vars.ZERNO_ACCESS_TOKEN || key}` },
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

const rows = [];
const add = (id, where, ru, kk) => rows.push([id, where, ru ?? "", kk ?? ""]);

// 1. Тексты интерфейса
const ru = readJson("messages/ru.json");
const kk = readJson("messages/kk.json");
for (const [id, text] of leaves(ru)) {
  const ns = id.split(".")[0];
  add(id, `${WHERE[ns] ?? ns}: ${id.slice(ns.length + 1)}`, text, get(kk, id));
}

// 2. Подписи языка в переключателе (не переводятся, но вычитываются)
const locales = readFileSync(join(root, "lib/i18n/locales.ts"), "utf8");
const kkLine = /kk:\s*\{\s*name:\s*"([^"]+)",\s*code:\s*"([^"]+)"/.exec(locales);
if (kkLine) {
  add("locales.kk.name", "Переключатель языка: название языка", "Казахский", kkLine[1]);
  add("locales.kk.code", "Переключатель языка: короткий код", "КАЗ", kkLine[2]);
}

// 3. Каталог из базы
const vars = env();
const categories = await rest(vars, "categories?select=slug,name,name_kk&order=sort");
for (const c of categories) add(`categories.${c.slug}.name`, `Категория: ${c.name}, название`, c.name, c.name_kk);

const filter = all ? "" : "&is_active=eq.true";
const products = await rest(
  vars,
  `products?select=slug,name,subtitle,description,name_kk,subtitle_kk,description_kk,is_active&order=id${filter}`,
);
for (const p of products) {
  for (const field of ["name", "subtitle", "description"]) {
    if (!p[field]) continue;
    add(`products.${p.slug}.${field}`, `Товар: ${p.name}, ${FIELD[field]}${p.is_active ? "" : " (скрыт)"}`, p[field], p[`${field}_kk`]);
  }
}

const quote = (v) => `"${String(v).replace(/"/g, '""')}"`;
const csv =
  "﻿" +
  [["id", "Где", "Русский", "Қазақша", "Замечание"], ...rows.map((r) => [...r, ""])]
    .map((r) => r.map(quote).join(";"))
    .join("\r\n") +
  "\r\n";
writeFileSync(join(root, "docs/kk-review.csv"), csv);

const empty = rows.filter((r) => !r[3]).length;
console.log(`docs/kk-review.csv: ${rows.length} строк, без перевода ${empty}`);
