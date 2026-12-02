---
name: 'Zerno — stages 7–8: languages RU / KK / EN and extended footer'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'server-first Next.js App Router (RSC + server actions) over Supabase; locale as request context, content translations as sibling columns'
scope: 'brownfield addendum: i18n of the storefront, translated catalog content, Kazakh-capable fonts, extended footer, the DB migration that enables them'
status: final
created: '2026-11-30'
updated: '2026-11-30'
binds: [stage-7, stage-8]
sources:
  - docs/front-end-spec.md (§2, §3, §4 — Sally, 2026-11-30)
  - docs/modernization-plan.md (stages 7–8, rules)
  - code at commit 559977c
  - supabase/migrations 20261111 … 20261201
companions: []
---

# Architecture Spine: «Зерно», stages 7–8

This is an addendum, not a rewrite. Everything built in stages 0–6 stays as it is. This document only
fixes the decisions that keep the stage 7–8 work consistent. *How it looks* is in
[`front-end-spec.md`](front-end-spec.md). *Why* and the process rules are in
[`modernization-plan.md`](modernization-plan.md). Nothing here is implemented yet.

## Design Paradigm

**Server-first App Router.** Server components read data and render text. Client components only
handle interaction. Server actions are the only mutation path from the storefront. Stages 7–8
add **one piece of request context, the active locale**. It is resolved once per request from a
cookie, and every layer reads it from that one place.

```mermaid
flowchart LR
  subgraph Browser
    SW[LanguageSwitcher<br/>header · drawer · footer]
    CC[Client components<br/>useTranslations]
    LS[(localStorage<br/>zerno-cart)]
  end
  subgraph Next["Next.js 16 (Vercel)"]
    ACT[app/actions/locale.ts<br/>setLocale]
    REQ[i18n/request.ts<br/>getRequestConfig]
    MSG[(messages/ru·kk·en.json)]
    RSC[Server components<br/>getTranslations / getLocale]
    LOC[lib/i18n/localized.ts]
  end
  DB[(Supabase Postgres<br/>*_kk / *_en columns)]

  SW -- "server action" --> ACT -- "Set-Cookie NEXT_LOCALE" --> SW
  SW -- "router.refresh()" --> RSC
  REQ -- reads cookie --> REQ
  REQ --> MSG
  RSC --> REQ
  RSC --> LOC
  RSC --> DB
  CC --> LOC
  CC --> LS
```

Dependency direction: `components/*` and `app/(store)/**` may depend on `lib/i18n/*` and
`next-intl`. `lib/i18n/*` depends on nothing in `app/` or `components/`. `app/admin/**` never
depends on the active locale (see AD-11).

## Invariants & Rules

### AD-1: The locale lives in a cookie, not in the URL [ADOPTED]

- **Binds:** every storefront route, all three switchers, SEO, cart, forms.
- **Prevents:** half the links carrying `/kk` while the other half silently drop it; the cart or a
  half-filled checkout form being lost when the language changes.
- **Rule:** the cookie is `NEXT_LOCALE`. Allowed values are exactly `ru | kk | en`. It lasts 1 year,
  with `SameSite=Lax`, `Path=/`, and is not `HttpOnly`. When the cookie is missing or invalid, the
  locale is `ru`. There is **no** `Accept-Language` detection. URLs have no locale segment, and no
  `/kk` or `/en` routes exist.
- **Trade-off accepted** (the owner asked for the reasoning):

  | Concern | Cookie (chosen) | URL `/kk`, `/en` |
  |---|---|---|
  | SEO | Search engines index only RU. No `hreflang`. | Each language is indexable, with `hreflang`. |
  | Cart | The cart is in `localStorage` either way, so it survives. The page does not reload, nothing flickers. | It survives too, but every switch is a full navigation. |
  | Forms | `router.refresh()` keeps client state, so checkout and profile input stay. | Navigating to another URL remounts the tree, and typed input is lost. |
  | Code churn | No route moves. The `proxy.ts` matcher stays as it is. | Every page moves under `app/[locale]/`. `Link`, `redirect` and `proxy.ts` all change. Auth redirects (`/login?next=`, `/auth/callback`) need locale handling. |
  | Shared links | A KK reader who shares a link sends a page that opens in RU. | The link keeps its language. |

  The shop sells inside Kazakhstan and gets its traffic from direct links and WhatsApp. Search on
  KK/EN is not a goal for stage 7. If it becomes one, it is a separate project
  (see *Deferred*).

### AD-2: next-intl in "without i18n routing" mode

- **Binds:** `next.config.ts`, `i18n/request.ts`, `app/layout.tsx`.
- **Prevents:** a second, hand-rolled locale resolver; reading the cookie in many places.
- **Rule:** `next-intl` 4.16.x, wrapped with `createNextIntlPlugin()` in `next.config.ts`, keeping
  the existing `turbopack.rules`. **Only** `i18n/request.ts` reads `NEXT_LOCALE`. Everything else
  calls `getLocale()` / `useLocale()`. Do not add next-intl middleware; `proxy.ts` keeps its current job and matcher.
  Reading cookies makes every route dynamic. They already are, because of the Supabase session.

### AD-3: One writer for the locale

- **Binds:** `LanguageSwitcher` (one component with three layouts: `menu` for the header, `segmented` for the drawer and the footer).
- **Prevents:** three switchers drifting apart; a client writing `document.cookie` with an
  unchecked value.
- **Rule:** only the server action `setLocale(locale)` in `app/actions/locale.ts` sets the cookie.
  It checks the value against the allowlist and ignores anything else. The client calls it inside
  `useTransition`, then calls `router.refresh()`. The URL and scroll position do not change. The `<html lang>` value comes from the
  locale, so it updates with the refresh.

### AD-4: UI strings in `messages/*.json`, Russian is the source

- **Binds:** every user-facing string in `app/(store)/**`, `components/**`, `lib/**`.
- **Prevents:** keys that exist in one language only; strings left hard-coded in components;
  two naming styles for keys.
- **Rule:**
  - Files are `messages/ru.json`, `messages/kk.json`, `messages/en.json`, with the same tree in each.
    The top-level namespaces are fixed: `common`, `meta`, `header`, `nav`, `search`, `catalog`, `product`,
    `cart`, `checkout`, `auth`, `account`, `order`, `footer`, `errors`, `video`, `language`.
    Keys are camelCase. Plurals and parameters use ICU syntax (`{count, plural, …}`).
  - `ru.json` is the source of truth and the type source: `global.d.ts` declares
    `AppConfig.Messages = typeof ru`. A key used in code but missing from `ru.json` fails `tsc`.
  - At runtime, `kk`/`en` messages are deep-merged **over** `ru`, so a missing key shows the Russian
    text, never the raw key.
  - `npm run i18n:check` compares the key sets of the three files and fails when they differ. Run it before every
    stage 7 commit.
  - The language names in the switcher (`Русский`, `Қазақша`, `English`, `RU`, `ҚАЗ`, `EN`) are
    constants in `lib/i18n/locales.ts`. They are **not** messages, because they are never translated.
  - Kazakh text is written in Cyrillic, with the correct letters ә ғ қ ң ө ұ ү һ і, and is
    proofread by a person (it is not a literal translation).
- **Example shape** (illustrative):
  ```json
  { "header": { "catalog": "Каталог", "language": "Язык: {name}" },
    "cart":   { "items": "{count, plural, one {# товар} few {# товара} many {# товаров} other {# товара}}" },
    "errors": { "stockLow": "Товара «{name}» осталось только {stock} шт." } }
  ```

### AD-5: Catalog translations go in sibling columns, with fallback to Russian

- **Binds:** `categories`, `products`, `lib/i18n/localized.ts`, every query that renders catalog text.
- **Prevents:** a join table plus a second set of RLS rules; each page inventing its own fallback;
  a fallback fragment rendered without `lang="ru"`.
- **Rule:**
  - New nullable columns:
    `categories.name_kk, name_en`; `products.name_kk, name_en, subtitle_kk, subtitle_en,
    description_kk, description_en`. Each has the same length check as its Russian column.
    The Russian columns (`name`, `subtitle`, `description`) keep their names and stay the source
    of truth.
  - These columns are not a `*_translations` table: there are 3 fixed locales and about 20 products,
    the existing RLS policies cover the new columns with no changes, and `select("*")` already returns them.
  - Fallback happens in **one** helper: `localized(row, field, locale) → { text, lang }`. If the
    `_kk`/`_en` value is `null` or blank after trimming, it returns the Russian value with `lang: "ru"`.
    The caller puts `lang` on the element only when it differs from the page locale.
    No "not translated" label is shown.
  - Slugs are not translated. `/product/kenya-aa` is the same in every language.

### AD-6: Search covers every language, whatever the active locale

- **Binds:** `lib/search.ts` (`searchFilter`), `components/SearchBox.tsx`, `app/(store)/catalog/page.tsx`.
- **Prevents:** header suggestions and the catalog page returning different results; a KK reader
  missing a product whose Kazakh text is still empty.
- **Rule:** `searchFilter` builds one `.or()` across `name, subtitle, description` and their `_kk`
  and `_en` versions. It does not take the locale into account. Results are shown through `localized()`. `cleanQuery` stays as it is.
  Its character class has no `\b` (the stage 6 fix), and Kazakh letters pass through.

### AD-7: Language-neutral codes in data, words in messages

- **Binds:** `GRINDS`, `ORDER_STATUSES`, variant weights, `formatDate`.
- **Prevents:** a Russian label stored as data that then needs a fourth set of translations.
- **Rule:**
  - `lib/types.ts` keeps only the **values** (`beans…`, `new…`). The labels move to messages
    (`product.grind.beans`, `order.status.shipped`). `grindLabel` / `statusLabel` / `variantText`
    receive a translator or locale and no longer read Russian constants.
  - Weight is shown from `product_variants.grams` with `common.weight.g` and `common.weight.kg`
    (`250 г` / `250 g`, `1 кг` / `1 kg`). The free-text `label` is used only when `grams` is null.
  - `formatDate(value, locale)` uses `Intl.DateTimeFormat` with `ru-RU`, `kk-KZ` or `en-GB`. The time
    zone is unchanged in this stage (see *Deferred*).

### AD-8: Money and order history do not depend on the language [ADOPTED]

- **Binds:** `formatPrice`, `orders.currency`, `order_items`, order № 1003.
- **Prevents:** order 1003 being shown in ₸; prices formatted differently per language; history
  rewritten after the fact.
- **Rule:**
  - The `formatPrice(value, currency = "KZT")` signature and output stay exactly as they are on
    every locale: `ru-RU` grouping, a non-breaking space, `₸`, and `₽` only for `currency = 'RUB'`.
  - `order_items.name` and `variant_label` are **snapshots at purchase time, in Russian**. They are
    never translated or rewritten. In the account and on the order page they render with
    `lang="ru"`. Only the labels around them (status, grind, headings) are translated.

### AD-9: Errors cross the server boundary as codes, never as text

- **Binds:** `create_order`, `app/(store)/checkout/actions.ts`, `account/profile/actions.ts`,
  `LoginForm`, `RegisterForm`, `PasswordForm`.
- **Prevents:** Russian text from the database appearing on KK/EN pages; each form mapping errors in its own way.
- **Rule:**
  - Server actions return `{ error: { key: string; params?: Record<string, string | number> } }`,
    where the key is an `errors.*` message key. The client translates it. Success messages work the same way.
  - `create_order` keeps every existing `message` word for word (an open tab running old code still
    works) and **adds** a stable code in `DETAIL`. For the stock case it adds parameters as JSON in `HINT`:

    | Situation | `DETAIL` | `HINT` |
    |---|---|---|
    | name / phone / address missing | `customer_required` | — |
    | empty cart | `cart_empty` | — |
    | more than 50 lines | `cart_too_large` | — |
    | bad quantity | `qty_invalid` | — |
    | product or variant inactive | `product_unavailable` | — |
    | unknown grind | `grind_invalid` | — |
    | not enough stock | `stock_low` | `{"variant_id":…, "stock":…}` |

  - `checkout/actions.ts` maps `error.details` to `errors.<camelCase>`. For `stock_low` it fills `{name}`
    with the **localized** product name, looked up by `variant_id`. Any unknown or missing code
    becomes `errors.orderFailed`. The client-side "prices changed" check returns `errors.priceChanged`.
  - Supabase Auth errors keep their current mapping by `error.code`. Only the target strings become keys.

### AD-10: The cart caches names for every language, and keeps its storage key

- **Binds:** `lib/cart.ts`, `refreshCartPrices`, cart, checkout, sticky buy bar, `AddToCart`.
- **Prevents:** Russian names in a KK cart until something triggers a refetch; carts saved before
  the release breaking.
- **Rule:** `CartItem` gains optional `name_kk`, `name_en`, `grams`. `name` stays Russian, and the
  storage key stays `zerno-cart`. Rendering goes through `localized()`. `refreshCartPrices`
  also selects `name_kk, name_en`, and `grams` from variants. Items saved without these fields still render, using the
  Russian name until the next refresh. `cartKey()` does not change.

### AD-11: The admin panel stays Russian

- **Binds:** `app/admin/**`.
- **Prevents:** admin labels following the shopper cookie; `<html lang="kk">` over Russian text.
- **Rule:** the admin panel has no switcher. `app/admin/(panel)/layout.tsx` and the admin login wrap their content
  in `lang="ru"`. Admin code calls locale-dependent helpers with an explicit `"ru"`. The product and
  category forms gain optional KK/EN fields with Russian labels. A blank field is saved as `null`, so the
  fallback applies. The save action lists these fields explicitly, as it already does for the others,
  so saving the product form never wipes translations.

### AD-12: Fonts are switched for Kazakh only, through CSS variables [ADOPTED]

- **Binds:** `app/layout.tsx`, `app/globals.css`, Tailwind `font-display` / `font-sans`.
- **Prevents:** a Kazakh heading or line of body text made from two fonts; RU/EN pages getting heavier.
- **Verified 2026-11-30** against the woff2 files Google Fonts serves (character map of every subset, weights 400 and 700):

  | Font | ә ғ қ ң ө ұ ү һ і | Note |
  |---|---|---|
  | Playfair Display (current display) | ✗ missing ә ғ қ ң ө ү һ | as the spec says |
  | Playfair (2.x, same designer) | ✓ all | considered, not used |
  | **Noto Serif Display** | ✓ all (400, 700) | **chosen for KK headings** |
  | **Manrope (current body)** | ✗ **missing ә ғ қ ң ұ** | its `cyrillic-ext` has only ө ү һ |
  | **Onest** | ✓ all (400, 600, 800) | **chosen for KK body text**; closest in tone to Manrope |
  | Golos Text · Inter | ✓ all | not used |

- **Rule** (the owner decided on 2026-11-30):
  - **RU and EN do not change:** Manrope for body text, Playfair Display for headings, set up exactly as now.
  - **KK headings use Noto Serif Display.** **KK body text uses Onest.** Both load through next/font
    with subsets `latin`, `cyrillic`, `cyrillic-ext`, weights 400 / 600 / 700 (the only ones the site
    uses), and `preload: false`, so RU/EN pages download nothing extra.
  - Mechanism: `app/globals.css` defines `--font-display` and `--font-sans` from the next/font
    variables. `:lang(kk)` redefines both. `[lang="kk"]:not(html)` also re-applies
    `font-family: var(--font-sans)`, so Kazakh fragments inside a RU/EN page (the switcher labels
    `Қазақша`, `ҚАЗ`) render with the KK font. A `lang="ru"` fallback fragment inside a KK page keeps
    the KK fonts, which cover Russian fully.
  - Acceptance check: «Қазақша дәмі — қою кофе» as a heading and as body text, and the switcher on a RU
    page, at 390 and 1440 px, with no mixed glyphs.

### AD-13: `<html lang>` and metadata follow the locale; one URL per page

- **Binds:** `app/layout.tsx`, every `metadata` / `generateMetadata`.
- **Prevents:** screen readers reading KK text with the Russian voice; Russian tab titles on KK/EN pages.
- **Rule:** `<html lang={await getLocale()}>`. Static `export const metadata` objects with Russian titles become
  `generateMetadata` calls that use `getTranslations("meta")`. The product title and description come
  from `localized()`. No `alternates.languages` and no `hreflang`, because there is only one URL (AD-1).

### AD-14: Footer content comes from one config file plus messages

- **Binds:** `components/Footer.tsx` (new, moved out of `app/(store)/layout.tsx`), `lib/site.ts`, `messages/*/footer`.
- **Prevents:** the footer's "Shop" column drifting from the header menu; contacts written into
  markup in three languages; links to pages that do not exist.
- **Rule:**
  - `lib/site.ts` holds language-neutral demo data: `city: "almaty"` and
    `hours: { days: "mon-sun", open: "10:00", close: "20:00" }`. The "Contacts" column shows **only the
    city and the opening hours**. The city name and the day range come from messages
    (`footer.city.almaty`, `footer.days.monSun`). [ADOPTED]
  - **No email, phone, WhatsApp or social links**, and no placeholders for them (the owner decided on 2026-11-30;
    `hello@zerno.kz` must not appear anywhere). `lib/site.ts` gets `email`, `phone` and `socials` fields only when real
    values exist. Until then the social icons block is not rendered at all. The brand column is logo plus tagline.
  - The "Shop" column comes from `getNavigation()`. That is the same source as the header and the drawer, so it is already localized.
  - "For customers" lists only routes that exist. Today that is just «Мои заказы» → `/account`. Delivery, Payment
    and Returns appear once their pages exist. There are no placeholder pages.
  - The Unsplash credit, `AdminLink`, and the `segmented` LanguageSwitcher move into the bottom row.
  - The sticky buy bar still hides when the footer appears (stage 2 logic). Re-check this, because the footer is taller now.

### AD-15: The migration adds only; back up first, then the database, then the code

- **Binds:** `supabase/migrations/20261202000000_i18n.sql`, `backups/`, the deploy order.
- **Prevents:** code that selects `name_kk` reaching a database without that column; a rollback
  that loses translations; order № 1003 changing.
- **Rule:** see *Migration & Rollback* below. The migration only adds nullable columns and
  re-creates `create_order` (same signature, same messages, plus `DETAIL`/`HINT`). It updates or deletes no rows.

### AD-16: All Kazakh text is proofread from one generated file [ADOPTED]

- **Binds:** `messages/kk.json`, the `*_kk` columns, `lib/i18n/locales.ts`, `scripts/kk-review.mjs`.
- **Prevents:** proofreaders working from three sources (JSON, admin panel, code); a Kazakh string
  added later and never reviewed; corrections applied to the wrong string.
- **Rule:**
  - `npm run i18n:kk-review` writes **`docs/kk-review.csv`**, one file holding **every** Kazakh string on the site.
    The owner and their family proofread it in Excel or Google Sheets.
  - Format: UTF-8 with a BOM (so Excel shows ә қ ң correctly), separator `;`, every field quoted.
    Columns: `id;Где;Русский;Қазақша;Замечание`.
  - Rows, in this order:
    1. UI messages: one row per leaf key of `ru.json`, with `id` = the key (`cart.empty`). `Қазақша` is
       the value from `kk.json`, or empty when the key is missing.
    2. Fixed labels from `lib/i18n/locales.ts` (`Қазақша`, `ҚАЗ`), with `id` = `locales.kk.*`.
    3. Catalog: one row per category name and per product name / subtitle / description, with
       `id` = `<table>.<slug>.<field>` (`products.kenya-aa.description`). The data is read with the anon key,
       so only active products are included. Inactive products are listed by an admin-only run of the script (`--all`).
  - `Где` is a short Russian hint for the reader ("Корзина, пустая", "Товар: Кения АА, описание").
    For messages it comes from the namespace map in the script.
  - An empty `Қазақша` cell means the site shows Russian there (fallback), so the proofreader can see what is still missing.
  - Corrections come back in the same file, in the `Қазақша` or `Замечание` column. An agent applies them by `id`:
    messages go into a normal commit. Catalog rows are a production data change, so they follow the AD-15 process
    (backup, show SQL, wait for «да»).
  - Regenerate the file before every review round and at the end of stage 7. The file holds no personal
    data and is committed.

## Consistency Conventions

| Concern | Convention |
|---|---|
| Locale codes | `ru`, `kk`, `en` everywhere (cookie, file names, column suffixes, `lang`). Never `kz` or `ru-RU`, except as the `Intl` tag inside formatters. |
| Column names | `<ruColumn>_<locale>`: `name_kk`, `description_en`. |
| Message keys | `namespace.camelCase`; enum labels are `namespace.group.<dbValue>` (`order.status.shipped`). |
| Server → client text | Message keys plus parameters (AD-9). Strings are never returned already translated. |
| Fallback | Always to Russian, always through `localized()` or the message merge. Never to an empty string or a raw key. |
| `lang` attribute | Set on an element only when its text is in a different language from the page. |
| Client components | `useTranslations(ns)`. Never import `messages/*.json` directly. |
| Server code | `getTranslations(ns)` / `getLocale()`. Never read `NEXT_LOCALE` directly. |

## Stack

| Name | Version |
|---|---|
| Next.js (App Router, Turbopack, `proxy.ts`) | 16.4.6 (installed) |
| React | 19.3.0 (installed) |
| next-intl | 4.16.2. The latest version on 2026-11-30; its peer dependencies include Next 16 and React 19; npm provenance present. |
| Supabase (`@supabase/ssr`, `supabase-js`) | 0.12.7 / 2.119 (installed) |
| Tailwind CSS | 4.3.3 (installed) |
| Fonts (next/font/google) | Manrope, Playfair Display (current, RU/EN); **Onest** and **Noto Serif Display** (new, KK only) |

## Structural Seed

```text
shop/
  messages/            ru.json (source) · kk.json · en.json
  i18n/request.ts      the only place that reads NEXT_LOCALE (AD-2)
  global.d.ts          AppConfig.Messages = typeof ru (AD-4)
  app/actions/locale.ts  setLocale, the only cookie writer (AD-3)
  lib/i18n/
    locales.ts         LOCALES, DEFAULT_LOCALE, native names and short codes
    localized.ts       localized(row, field, locale) → { text, lang } (AD-5)
  lib/site.ts          footer city and opening hours (AD-14)
  components/
    LanguageSwitcher.tsx  variants: menu | segmented (AD-3)
    Footer.tsx            stage 8
  scripts/i18n-check.mjs  key-set parity (AD-4)
  scripts/kk-review.mjs   writes docs/kk-review.csv for proofreading (AD-16)
  supabase/migrations/20261202000000_i18n.sql
```

```mermaid
erDiagram
  categories ||--o{ products : "category_id"
  products ||--o{ product_variants : "product_id"
  orders ||--o{ order_items : "order_id"
  categories {
    text name "RU, source"
    text name_kk "new, nullable"
    text name_en "new, nullable"
  }
  products {
    text name "RU"
    text name_kk "new"
    text name_en "new"
    text subtitle_kk "new"
    text subtitle_en "new"
    text description_kk "new"
    text description_en "new"
  }
  order_items {
    text name "RU snapshot, never translated"
    text variant_label "RU snapshot"
  }
```

## Migration & Rollback

Process (plan rule): **back up → show the SQL → wait for "да" → apply**.

```mermaid
sequenceDiagram
  participant Dev
  participant Local as PGlite (local)
  participant Prod as Supabase prod
  participant Vercel
  Dev->>Prod: 1. Backup (read-only)
  Dev->>Local: 2. Apply migration, then rollback, then compare
  Dev->>Dev: 3. Show SQL, wait for «да»
  Dev->>Prod: 4. supabase db push --dry-run, then push
  Dev->>Prod: 5. Post-checks (№1003, counts)
  Dev->>Vercel: 6. vercel deploy --prod (stage 7 code)
  Note over Prod,Vercel: Old code keeps working after step 4:<br/>columns are nullable and the error messages are unchanged
```

**1. Backup, before anything else.** Save to
`C:\Users\NourMohammad\Desktop\Projects\backups\zerno-<date>-before-i18n\` (git-ignored):
- data of `categories`, `products`, `product_variants`, `orders`, `order_items`
  (`supabase db dump --data-only` scoped to these tables, or `COPY … TO STDOUT` per table);
- the current definition of `create_order` (`pg_get_functiondef`), saved as `create_order.before.sql`;
- `supabase migration list --remote` output;
- `checks.before.txt`: row counts per table, plus
  `select number, total, currency from orders where number = 1003`, which must give `1003 | 3910 | RUB`.

**2. Migration `20261202000000_i18n.sql`**, inside one `begin … commit`:
- `alter table … add column … text` with length checks (AD-5). No defaults and no backfill.
- `create or replace function public.create_order(...)`: the 20261130 body plus
  `using detail = '<code>'` (and `hint` for `stock_low`) on every `raise` (AD-9).
- A closing `do $$ … $$` block with assertions that roll everything back if any fails: order 1003 still `RUB`/3910; row counts
  equal to the values hard-coded from `checks.before.txt`; every new column is null.

**3. Rollback `rollback-i18n.sql`** (in the backup folder, not in git):
1. Redeploy the previous Vercel build (code first, so nothing selects the dropped columns).
2. Export the translations: `copy (select id, name_kk, … from products) to …` and the same for categories, so the work is not lost.
3. `drop column` for every new column, and restore `create_order` from `create_order.before.sql`.
4. Run the same assertions as step 2.
Test the full apply → rollback → compare cycle on PGlite before production, as was done in stage 4.

**Translations are data, not part of the migration.** They are entered later in the admin panel, or with a separate
data script that goes through the same backup → SQL → «да» process, once the Kazakh texts are proofread.

## Must not break: regression checklist

Run on the production site, at 390 and 1440 px, in each of RU, KK and EN, before reporting stage 7 as done.

| Area | What to check | Guarded by |
|---|---|---|
| Sign-in / registration | Both succeed; wrong password, existing email and weak password errors are translated; `?next=` redirect works | AD-9, AD-1 (no route moves) |
| Account | Orders, favorites, profile save, password change, "Repeat order" | AD-8, AD-9, AD-10 |
| Cart | Survives a language switch with no reload; lines per variant+grind unchanged; totals in ₸ | AD-1, AD-3, AD-10 |
| Variants | Weight and grind labels per language; price "from"; the sticky bar | AD-7 |
| Search | Header suggestions = catalog results; Kazakh query with ә/қ works | AD-6 |
| Gallery | Swipe, arrows, counter unaffected; alt text localized | AD-4 |
| Video tour | Plays; KK/EN show the "Video in Russian" note | AD-4 (`video.*`) |
| Admin | Fully Russian whatever the cookie is; product save keeps translations and gram weights | AD-11 |
| Prices | ₸ everywhere; order № 1003 shows 3 910 ₽ in the account and in admin | AD-8, AD-15 assertions |
| Checkout | Errors from `create_order` translated; a placed order still writes Russian snapshots | AD-8, AD-9 |
| Fonts | No mixed glyphs in KK headings or body text | AD-12 |

## Owner decisions (2026-11-30)

| Question | Decision | Recorded in |
|---|---|---|
| Fonts for Kazakh (Manrope lacks ә ғ қ ң ұ) | KK body text in Onest, KK headings in Noto Serif Display; RU/EN unchanged | AD-12 |
| Placeholder social links | No social block at all until real links exist | AD-14 |
| Demo email `hello@zerno.kz` | Not used anywhere. The footer shows only the city and the opening hours | AD-14 |
| Who proofreads Kazakh | The owner and their family, from one file `docs/kk-review.csv` | AD-16 |

There are no open questions left for stage 7–8 architecture.

## Implementation notes (2026-12-02)

- **AD-9, AD-15:** `create_order` was not re-created. The migration only adds columns; the site maps
  the unchanged Russian `create_order` messages to `errors.*` keys (`app/(store)/checkout/errors.ts`)
  and would prefer a `DETAIL` code if one is added later.
- **AD-4:** a `home` namespace was added to the fixed list for the home page texts.
- **AD-11:** categories have no edit form in the admin, so KK/EN names can be entered only for a new
  category; existing ones were filled by the 7.17 data script.

- **UX-DR7, FR15:** superseded on 2026-12-02. The video tour now exists in each language
  (`zerno-tour-<locale>.mp4`, picked by the active locale), so the «Видео на русском» note and the
  `video.inRussian` key were removed.

## Deferred

| Item | Why it can wait / revisit when |
|---|---|
| Locale-prefixed URLs and `hreflang` | Only if search traffic in KK/EN becomes a goal. It would be a separate migration of the route tree (AD-1). |
| Subtitles or a KK/EN voice-over for the video tour | Needs content. The note under the video covers it meanwhile. The video also shows old ₽ prices, a known issue. |
| Supabase Auth emails (confirmation, password reset) in KK/EN | They are configured in the Supabase dashboard, not in code. Revisit when the email templates are customised. |
| `formatDate` time zone `Europe/Moscow` | Existing behaviour; Almaty is UTC+5. Fix it as a separate small change so stage 7 does not change existing dates. |
| Number format per language (`6,500 ₸` in EN) | One format everywhere is intentional (AD-8). Revisit only if EN readers complain. |
| Kazakh Latin script | The site uses Cyrillic. Revisit if the official switch to Latin script reaches commerce. |
| Delivery / Payment / Returns pages | Need texts from the owner. The footer adds the links once the pages exist (AD-14). |
| Locale switch when cookies are blocked | Spec §2.7 says the language "works until reload". With the cookie blocked the switch has no effect at all, and sign-in fails too. Accepted; spec §2.7 corrected on 2026-11-30. |
| Email, phone, WhatsApp and social links in the footer | Added to `lib/site.ts` only when the shop has real ones (AD-14). |
