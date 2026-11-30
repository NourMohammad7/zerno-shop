---
status: final
stepsCompleted: [step-01-validate-prerequisites, step-02-design-epics, step-03-create-stories, step-04-final-validation]
inputDocuments:
  - docs/modernization-plan.md
  - docs/architecture.md
  - docs/front-end-spec.md
created: '2026-11-30'
author: John (PM, BMAD)
scope: 'stages 7–8 and the final run: languages RU / ҚАЗ / EN, the extended footer, and the full three-language check of the live site (story 8.3)'
---

# Zerno - Epic Breakdown

## Overview

This document breaks stages 7 and 8 of [`modernization-plan.md`](modernization-plan.md) into epics and
small stories for the developer agent. It is built from the plan (the requirements and the process
rules), [`front-end-spec.md`](front-end-spec.md) §2–§4 (how it looks and behaves) and
[`architecture.md`](architecture.md) AD-1…AD-16 (how it is built). When this file and those documents
disagree, those documents win; fix this file.

Epics are numbered 7 and 8 to match the plan's stages.

### Story conventions (apply to every story)

**Small and shippable.** Each story is done, checked and deployed on its own, in order. After a story
is deployed, the live site works, with no half-finished screens visible to shoppers.

**Definition of done** (plan rule): check locally (`npm run lint`, `npx tsc --noEmit`, `npm run build`,
and from story 7.1 on `npm run i18n:check`) → one commit for the story → `git push` →
`npx vercel deploy --prod --yes` from `shop/` → status Ready (`vercel ls`) → check the live site →
short report. `git push` alone does not update the site.

**Mandatory acceptance criteria.** Every story ends with these two criteria, written out in the story:

1. **Existing functionality not broken.** The *regression baseline* below passes on the live site,
   plus the story-specific items named in the story.
2. **Checked on the live site through the browser MCP in all three languages.** On
   https://zerno-shop.vercel.app, at 390 px and 1440 px, in RU, ҚАЗ and EN, with no errors in the
   browser console.

**Regression baseline (RB).** Run on the live site after every deploy:

| # | Check |
|---|---|
| RB-1 | Sign-in with a test account works (ask the user for one if none exists); `/login?next=` returns to the page you started from; the registration form shows its errors (existing email, weak password) without creating a user |
| RB-2 | Account: orders list, favorites, profile save, password change, «Повторить заказ» |
| RB-3 | Cart: add a product with a weight and grind, change quantity, remove; totals in ₸; the cart survives a reload |
| RB-4 | Checkout page opens with the cart contents (do **not** submit a real order) |
| RB-5 | Catalog, live search in the header, product page with variants, gallery, sticky buy bar on mobile |
| RB-6 | Mobile drawer (☰) and the account menu open, close and work from the keyboard |
| RB-7 | Video tour on the home page plays |
| RB-8 | Admin panel: sign in, product list, open and save a product without changing it (variant weights stay the same); order № 1003 shows 3 910 ₽ |

**Switching languages during checks.** Until story 7.19 launches the languages, the switchers are
shown only to testers (see D-1). In the browser MCP, run `document.cookie = "zerno-preview=1; path=/"`
once, then reload. Before story 7.3 there is no switcher yet: set the locale for the check with
`document.cookie = "NEXT_LOCALE=kk; path=/"` (or `en`, `ru`) and reload. Writing the cookie by hand is
only for testing; product code writes it only through `setLocale` (AD-3).

**Database changes.** Any change to the production database (schema or data): **first** back up the
affected tables to `C:\Users\NourMohammad\Desktop\Projects\backups\<folder>\`, **then** show the full
SQL to the user, **then** wait for the user's «да». Nothing is applied before «да». Backups,
rollback scripts and screenshots are never committed.

**Kazakh.** Cyrillic script with ә ғ қ ң ө ұ ү һ і, natural wording, not a literal translation.
Every Kazakh string is proofread by the owner from `docs/kk-review.csv` (AD-16) before the languages
go public (story 7.19).

### Delivery decision D-1 (added by PM, confirmed by the owner on 2026-11-30)

**The language switchers stay hidden from shoppers until story 7.19.** Stage 7 is delivered in
19 small deploys. If the switcher were public from the first deploy, a ҚАЗ/EN shopper would see a
half-translated site for days, and Kazakh text before proofreading. So:

- `lib/i18n/locales.ts` exports `switcherVisible()`: true when the cookie `zerno-preview=1` is set.
  Story 7.19 deletes the gate and the switchers become public.
- A shopper without either cookie gets RU, as today (AD-1 default). The server still honours a valid
  `NEXT_LOCALE`, so testers can check every story in all three languages on the live site.
- Missing translations fall back to Russian (AD-4 message merge, AD-5 `localized()`), never to a raw key.

The owner confirmed this on 2026-11-30: the switchers stay hidden until story 7.19, and testers use
the `zerno-preview=1` cookie.

## Requirements Inventory

### Functional Requirements

FR1: A shopper on desktop (≥ 768 px) can choose RU, ҚАЗ or EN from a language menu in the header, between search and the account menu.
FR2: A shopper on mobile (< 768 px) can choose the language from a segmented switcher, the last block of the drawer.
FR3: A shopper can choose the language from a segmented switcher in the footer, on mobile and desktop.
FR4: The choice is stored in the `NEXT_LOCALE` cookie (`ru | kk | en`, 1 year, `SameSite=Lax`, `Path=/`). The first visit is always RU; no detection from the browser.
FR5: Switching the language keeps the URL, the scroll position, the cart, the selected weight and grind, and anything typed into forms; the page does not fully reload.
FR6: `<html lang>`, the tab title and the page description follow the active language.
FR7: All storefront UI text is translated: header, menu, drawer, account menu, search, home page, catalog, product, variants, gallery, sticky buy bar, cart, checkout, registration, sign-in, account, order page, form errors, footer, video tour note.
FR8: Category names and product names, subtitles and descriptions are shown in the active language; when a translation is missing, the Russian text is shown with `lang="ru"` and no "not translated" label.
FR9: Search finds products by their Russian, Kazakh and English text whatever the active language; header suggestions and the catalog page give the same results; Kazakh letters work in queries.
FR10: Errors from placing an order (`create_order`) are shown in the active language, chosen by error code.
FR11: Sign-in, registration, profile and password errors and success messages are shown in the active language.
FR12: Grind labels, order statuses, weights (`250 г` / `250 g`) and dates are shown in the active language.
FR13: Prices are in ₸ with the same format in every language; order № 1003 still shows 3 910 ₽; product names saved in past orders stay in Russian.
FR14: The admin panel stays fully Russian whatever the shopper cookie is; an admin can enter KK and EN names, subtitles and descriptions for products, and KK and EN names for categories; saving a product never wipes translations or weights.
FR15: On ҚАЗ and EN, the video tour shows a note that the video is in Russian.
FR16: `npm run i18n:kk-review` writes `docs/kk-review.csv` with every Kazakh string on the site, for proofreading in Excel or Google Sheets; corrections come back in the same file and are applied by `id`.
FR17: The footer has the columns Brand (logo and tagline), Shop (from `getNavigation()`, same as the header), For customers («Мои заказы» → `/account` only) and Contacts (only «Алматы» and «пн–вс 10:00–20:00»).
FR18: The footer's bottom row has © 2026 Зерно, the Unsplash photo credit, the admin link (admins only) and the language switcher.
FR19: The footer has no email, phone, WhatsApp, social links or placeholders for them, and no link to a page that does not exist; `hello@zerno.kz` appears nowhere.
FR20: Before stages 7–8 are reported done, the whole live site is checked on mobile and desktop in all three languages, test orders and test users are removed, and a final report is written (plan, «Финал»).

### NonFunctional Requirements

NFR1: Kazakh text renders with no mixed glyphs: KK headings in Noto Serif Display, KK body text in Onest; RU and EN fonts unchanged; RU/EN pages download no extra font files (AD-12).
NFR2: Accessibility: the header language menu works like the account menu (`aria-haspopup`, `aria-expanded`, `role="menu"`, `menuitemradio` with `aria-checked`, ↑/↓, Home/End, Enter, Esc, click outside); targets at least 44 px; each language name has its own `lang`; footer text contrast at least 4.5:1 with a visible focus ring.
NFR3: Layouts checked at 390, 768, 1024 and 1440 px; at 768–1023 px the header does not wrap to two lines in any language.
NFR4: Existing functionality keeps working (regression baseline RB-1…RB-8 and the architecture's regression checklist).
NFR5: Production database safety: backup first, show the SQL, wait for «да»; the migration only adds; apply → rollback → compare is tested on PGlite first; order № 1003 and row counts are asserted.
NFR6: Each story ships on its own: commit → push → Vercel CLI deploy → Ready → live check → report.
NFR7: No Blizzard assets, logos, fonts or texts; no flags for languages.
NFR8: Backups, rollback scripts, screenshots and customer personal data are never committed.
NFR9: The three message files always have the same keys (`npm run i18n:check`); a key used in code but missing from `ru.json` fails `tsc`.
NFR10: Kazakh text uses Cyrillic with ә ғ қ ң ө ұ ү һ і, is not a literal translation, and is proofread by the owner before the languages go public.

### Additional Requirements

From [`architecture.md`](architecture.md):

- No starter template: this is a brownfield addendum. Everything from stages 0–6 stays.
- AD-1: locale only in the `NEXT_LOCALE` cookie; no `/kk` or `/en` routes, no `hreflang`, no `Accept-Language`.
- AD-2: `next-intl` 4.16.2 without i18n routing, `createNextIntlPlugin()` in `next.config.ts` keeping `turbopack.rules`; only `i18n/request.ts` reads the cookie; no next-intl middleware; `proxy.ts` unchanged.
- AD-3: one cookie writer, the server action `setLocale` in `app/actions/locale.ts`, with an allowlist; client calls it inside `useTransition`, then `router.refresh()`. One `LanguageSwitcher` component with `menu` and `segmented` variants.
- AD-4: `messages/ru.json` (source and type source via `global.d.ts`), `kk.json`, `en.json`; fixed namespaces `common, meta, header, nav, search, catalog, product, cart, checkout, auth, account, order, footer, errors, video, language`; camelCase keys; ICU plurals; kk/en deep-merged over ru at runtime; language names are constants in `lib/i18n/locales.ts`.
- AD-5: nullable sibling columns `categories.name_kk, name_en`; `products.name_kk, name_en, subtitle_kk, subtitle_en, description_kk, description_en` with the same length checks as the Russian columns; fallback only in `localized(row, field, locale) → { text, lang }`; slugs are not translated.
- AD-6: `searchFilter` searches all nine text columns, independent of the locale; `cleanQuery` unchanged.
- AD-7: `GRINDS` / `ORDER_STATUSES` keep only values, labels move to messages; weight from `product_variants.grams` with `common.weight.g` / `common.weight.kg`; `formatDate(value, locale)` with `ru-RU` / `kk-KZ` / `en-GB`, time zone unchanged.
- AD-8: `formatPrice` output unchanged on every locale; `order_items.name` and `variant_label` are Russian snapshots shown with `lang="ru"`.
- AD-9: server actions return `{ error: { key, params } }`; `create_order` keeps every message word for word and adds a code in `DETAIL` (`customer_required, cart_empty, cart_too_large, qty_invalid, product_unavailable, grind_invalid, stock_low`) and JSON in `HINT` for `stock_low`; unknown code → `errors.orderFailed`; price check → `errors.priceChanged`.
- AD-10: `CartItem` gains optional `name_kk`, `name_en`, `grams`; storage key `zerno-cart` and `cartKey()` unchanged; old carts still render.
- AD-11: admin has no switcher and renders with `lang="ru"`; admin calls locale helpers with `"ru"`; KK/EN fields in product and category forms; blank saves as `null`; the save action lists the fields explicitly.
- AD-12: fonts as in NFR1, via CSS variables, `:lang(kk)` and `[lang="kk"]:not(html)`; subsets latin, cyrillic, cyrillic-ext; weights 400/600/700; `preload: false`.
- AD-13: `<html lang={await getLocale()}>`; static `metadata` becomes `generateMetadata` with `getTranslations("meta")`; product title and description through `localized()`.
- AD-14: `components/Footer.tsx` (moved out of `app/(store)/layout.tsx`); `lib/site.ts` with `city: "almaty"` and `hours`; city and day range from messages; Shop column from `getNavigation()`; sticky buy bar still hides at the footer.
- AD-15: migration `supabase/migrations/20261202000000_i18n.sql` adds columns and re-creates `create_order` only; backup to `backups\zerno-<date>-before-i18n\` (table data, `create_order.before.sql`, migration list, `checks.before.txt`); closing assertion block; `rollback-i18n.sql` outside git; database first, then code.
- AD-16: `scripts/kk-review.mjs` → `docs/kk-review.csv`, UTF-8 with BOM, `;` separator, every field quoted, columns `id;Где;Русский;Қазақша;Замечание`; rows: message keys, `locales.kk.*`, catalog `<table>.<slug>.<field>`; anon key by default, `--all` for admins; catalog corrections follow the database rule.
- Deferred, not in these epics: locale URLs and `hreflang`, video subtitles or voice-over, Supabase Auth emails in KK/EN, the `formatDate` time zone, per-language number formats, Kazakh Latin script, Delivery / Payment / Returns pages, real contacts and social links.

### UX Design Requirements

From [`front-end-spec.md`](front-end-spec.md):

UX-DR1: Header language button (≥ 768 px), between search and the account menu: ghost round button like the account menu, transparent, `hover:bg-ink/5`, height 44 px, own outline globe SVG 18 px in `currentColor`, chevron ▾. 768–1279 px: globe only in a 44×44 button, with `aria-label` «Язык: Русский» (translated). From 1280 px: globe + code («🌐 RU ▾»).
UX-DR2: Header language menu: opens downward, right-aligned to the button, ~220 px wide, `card` background, `line` border, `rounded-2xl`, soft shadow; rows at least 44 px: ✓ in `accent` for the current language, full name `font-semibold`, code in `muted` on the right; hover and focus `paper`; clicking the current language just closes the menu; the language menu and the account menu are mutually exclusive.
UX-DR3: Language names and codes are never translated: Русский/RU, Қазақша/ҚАЗ, English/EN, each with its own `lang`; no flags.
UX-DR4: Drawer switcher (< 768 px): last block of the drawer, under the account block, pinned (`shrink-0`) so it is visible without scrolling, also on 667 px tall screens; label «Язык» `text-xs uppercase tracking-wide text-paper/60`; track `rounded-full border border-paper/20 p-1`, three equal 44 px cells; selected `bg-paper text-ink`, others `text-paper/80`, hover `bg-paper/10`; no language switcher in the mobile header bar.
UX-DR5: Switch feedback: the pressed option looks selected at once; the others are inactive (`opacity-60`) during the transition; no full-screen spinner; the drawer stays open after a switch and focus stays on the pressed cell; all switchers show the new language afterwards.
UX-DR6: Fonts for Kazakh per AD-12, checked with «Қазақша дәмі — қою кофе» as a heading and as body text, and the switcher on a RU page, at 390 and 1440 px.
UX-DR7: On ҚАЗ/EN, under the video tour, a note «Видео на русском» in the active language.
UX-DR8: Footer desktop (≥ 1024 px): dark footer `bg-ink`, text `paper`; container `max-w-6xl px-5`; grid `grid-cols-[1.4fr_1fr_1fr_1.2fr] gap-10`, `pt-14 pb-8`; column headings `text-xs font-bold uppercase tracking-[0.14em] text-paper/60`; links `text-sm text-paper/80`, hover `text-paper` with underline, row step at least 32 px, focus ring `#e8a87c`; accent on dark is `#e8a87c`, never `accent` #b4532a.
UX-DR9: Footer bottom row: divider `border-paper/10`, `text-xs text-paper/60`, «© 2026 Зерно · Фото: Unsplash · Админ-панель» on the left, «Язык» + segmented switcher on the right.
UX-DR10: Footer tablet (768–1023 px): brand full width on top, three columns below.
UX-DR11: Footer mobile (< 768 px): left-aligned, no accordions, no centring; brand, then two link columns (Shop | For customers, with Contacts under For customers while it has one link); language switcher full width as its own block; then the bottom row; every link at least 44 px tall (`min-h-11 flex items-center`); no "back to top" button.
UX-DR12: Footer accessibility: `<footer>`, `<nav aria-label="Магазин">`, `<nav aria-label="Покупателям">`, contacts in `<address>`, column headings are `<h2>`; every footer text, heading and `aria-label` translated.
UX-DR13: The sticky buy bar on the product page still hides at the footer, with the taller footer.
UX-DR14: At 768–1023 px in ҚАЗ/EN the header does not wrap; shorten menu labels if needed.

### FR Coverage Map

FR1: Epic 7 - Story 7.3 (header language menu)
FR2: Epic 7 - Story 7.3 (drawer switcher)
FR3: Epic 8 - Story 8.2 (footer switcher)
FR4: Epic 7 - Story 7.1 (cookie, default RU) and 7.3 (writing it)
FR5: Epic 7 - Story 7.3 (no reload), re-checked in 7.8 (cart, checkout form) and 7.10 (profile form)
FR6: Epic 7 - Story 7.1 (`<html lang>`), 7.4 to 7.10 (metadata per page), 7.13 (product metadata)
FR7: Epic 7 - Stories 7.4 to 7.10, 7.12; Epic 8 - Story 8.1 (footer)
FR8: Epic 7 - Stories 7.11 (columns), 7.13 (rendering), 7.17 (content)
FR9: Epic 7 - Story 7.14
FR10: Epic 7 - Stories 7.11 (codes in the database) and 7.12 (translated on the site)
FR11: Epic 7 - Stories 7.9 (sign-in, registration) and 7.10 (profile, password)
FR12: Epic 7 - Stories 7.7 (grind, weight), 7.10 (statuses, dates)
FR13: Epic 7 - Stories 7.8 and 7.10 (checked wherever prices and orders appear)
FR14: Epic 7 - Stories 7.1 (admin `lang="ru"`) and 7.15 (KK/EN fields)
FR15: Epic 7 - Story 7.5
FR16: Epic 7 - Stories 7.16 (generator) and 7.18 (applying corrections)
FR17: Epic 8 - Story 8.1
FR18: Epic 8 - Stories 8.1 (©, credit, admin link) and 8.2 (switcher)
FR19: Epic 8 - Story 8.1
FR20: Epic 8 - Story 8.3 (final run)

## Epic List

### Epic 7: The shop speaks Russian, Kazakh and English

A shopper can read the whole storefront in RU, ҚАЗ or EN: interface, catalog content, errors, and
switch at any moment from the header or the drawer without losing the cart or typed input. The
admin keeps a Russian panel and can enter translations. Built in small hidden steps (D-1) and made
public in the last story, after the owner has proofread the Kazakh.
**FRs covered:** FR1, FR2, FR4, FR5, FR6, FR7, FR8, FR9, FR10, FR11, FR12, FR13, FR14, FR15, FR16

### Epic 8: The footer answers questions before purchase

A shopper scrolling to the bottom finds the shop's sections, «Мои заказы», where and when the shop
works (Алматы, пн–вс 10:00–20:00) and a language switcher, on a dark footer in their language,
with no empty links or fake contacts. Builds on Epic 7 (messages and `LanguageSwitcher`); Epic 7
does not need Epic 8. Ends with the final run of the whole site in three languages (story 8.3).
**FRs covered:** FR3, FR7 (footer), FR17, FR18, FR19, FR20

**Why two epics and not one:** the footer touches different files (`components/Footer.tsx`,
`lib/site.ts`) and is a separate user outcome. Epic 7 is long, but its design is settled, so it
stays one epic with ordered stories rather than being split by technical layer.

## Epic 7: The shop speaks Russian, Kazakh and English

A shopper can read the whole storefront in RU, ҚАЗ or EN and switch at any moment without losing
anything; the admin stays Russian; Kazakh is proofread before launch.

### Story 7.1: Locale plumbing, with no visible change

As a shopper,
I want the site to know which language I chose and remember it,
So that every later page can be shown in that language.

**Acceptance Criteria:**

**Given** `next-intl` 4.16.2 is installed and `next.config.ts` is wrapped with `createNextIntlPlugin()` with the existing `turbopack.rules` kept (AD-2)
**When** the site is built and deployed
**Then** `i18n/request.ts` is the only code that reads `NEXT_LOCALE`; a missing or invalid value gives `ru`; there is no next-intl middleware, no `/kk` or `/en` route, and `proxy.ts` is unchanged
**And** `lib/i18n/locales.ts` exports `LOCALES = ["ru","kk","en"]`, `DEFAULT_LOCALE = "ru"`, the native names and short codes (Русский/RU, Қазақша/ҚАЗ, English/EN) and `switcherVisible()` (D-1)

**Given** `messages/ru.json`, `kk.json` and `en.json` exist with the fixed namespaces of AD-4 (they may hold only a few keys for now)
**When** `npm run i18n:check` runs
**Then** it passes when the three key sets match and fails, naming the key, when one file has a key the others lack
**And** `global.d.ts` declares `AppConfig.Messages = typeof ru`, so an unknown key fails `tsc`
**And** at runtime kk and en are deep-merged over ru, so a missing key shows Russian, never the raw key

**Given** the server action `setLocale(locale)` in `app/actions/locale.ts`
**When** it is called with `ru`, `kk` or `en`
**Then** it sets `NEXT_LOCALE` for 1 year, `SameSite=Lax`, `Path=/`, not `HttpOnly`
**And** any other value is ignored and the cookie is unchanged

**Given** `app/layout.tsx` renders `<html lang={await getLocale()}>` (AD-13)
**When** the cookie is `kk` or `en`
**Then** `<html lang>` is `kk` or `en`, and all text is still Russian (nothing translated yet)
**And** `app/admin/(panel)/layout.tsx` and the admin sign-in wrap their content in `lang="ru"` (AD-11)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken: a shopper with no cookie sees exactly the site as before, and the admin panel is unchanged

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px with `NEXT_LOCALE` set to `ru`, `kk` and `en` in turn
**Then** `<html lang>` matches the cookie, every page renders, `NEXT_LOCALE=xx` gives `ru`, the admin root element has `lang="ru"` in all three cases, and the console has no errors

### Story 7.2: Kazakh fonts with no mixed glyphs

As a Kazakh-reading shopper,
I want Kazakh headings and text to be set in one font each,
So that words like «Қазақша» do not look broken.

**Acceptance Criteria:**

**Given** Noto Serif Display and Onest are loaded through `next/font/google` with subsets `latin`, `cyrillic`, `cyrillic-ext`, weights 400/600/700 and `preload: false` (AD-12)
**When** `app/globals.css` defines `--font-display` / `--font-sans` from the next/font variables
**Then** `:lang(kk)` switches headings to Noto Serif Display and body text to Onest
**And** `[lang="kk"]:not(html)` re-applies `font-family: var(--font-sans)`, so a Kazakh fragment on a RU/EN page uses Onest
**And** RU and EN pages keep Manrope and Playfair Display exactly as before and download no new font file (checked in the network panel)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, and RU pages look identical to before (headings, body text, sizes, line breaks)

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN (cookie set by hand), with «Қазақша дәмі — қою кофе» inserted once into a heading and once into a paragraph through the console
**Then** on ҚАЗ both lines render each in a single font with no fallback glyphs, on RU and EN the fonts are unchanged, and the console has no errors

### Story 7.3: Language switcher in the header and the drawer

As a shopper,
I want to switch between RU, ҚАЗ and EN from the header or the mobile drawer,
So that I can read the shop in my language from the first screen.

**Acceptance Criteria:**

**Given** `components/LanguageSwitcher.tsx` with the `menu` variant (UX-DR1, UX-DR2)
**When** the page is ≥ 768 px wide and `switcherVisible()` is true
**Then** the button sits between search and the account menu: globe only at 768–1279 px (with a translated `aria-label`), «🌐 RU ▾» from 1280 px
**And** the menu lists Русский / Қазақша / English, each with its own `lang`, a ✓ on the current one, no flags
**And** keyboard and ARIA behave like `AccountMenu.tsx`: click, Enter, Space or ↓ opens with focus on the current language; ↑/↓, Home/End; Enter selects; Esc closes and returns focus; click outside closes; opening it closes the account menu and the other way round

**Given** the `segmented` variant (UX-DR4)
**When** the drawer is open below 768 px and `switcherVisible()` is true
**Then** it is the last, pinned block under the account block, visible without scrolling on a 667 px tall screen, with three 44 px cells; the mobile header bar has no switcher

**Given** a shopper picks a language (UX-DR5, AD-3)
**When** the switcher calls `setLocale` inside `useTransition` and then `router.refresh()`
**Then** the URL and scroll position stay; the cart, selected weight and grind stay; `<html lang>` and every switcher show the new language; the drawer stays open with focus on the pressed cell
**And** while waiting, the other options are inactive (`opacity-60`) with no full-screen spinner

**Given** `switcherVisible()` is false (a normal shopper)
**When** any page is opened
**Then** no switcher is rendered anywhere (D-1)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site, without the preview cookie
**Then** existing functionality is not broken, the header and drawer look exactly as before, and the account menu still works from the keyboard

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390, 768, 1280 and 1440 px with `zerno-preview=1`, switching RU → ҚАЗ → EN → RU from the header and from the drawer
**Then** each switch keeps the URL, scroll and cart, `<html lang>` follows, the choice survives a reload, and the console has no errors

### Story 7.4: Header, menu, drawer, account menu and search in three languages

As a shopper,
I want the parts of the site I see on every page in my language,
So that I can find my way around.

**Acceptance Criteria:**

**Given** messages in `header`, `nav`, `search`, `language` and `common` for every fixed string in the header, desktop menu, drawer (including «Весь раздел», «Весь каталог», the account block), `AccountMenu`, `HeaderSearch`, `SearchBox` and `CartLink`
**When** the page renders in RU, ҚАЗ or EN
**Then** all these strings, `aria-label`s and placeholders come from messages, through `useTranslations` / `getTranslations` only (never by importing JSON)
**And** RU text is word for word as before
**And** «Ничего не найдено» and the search hints are translated; category names from the database stay Russian for now (story 7.13)

**Given** the header at 768–1023 px (UX-DR14)
**When** it is shown in ҚАЗ and EN
**Then** it does not wrap to two lines; if it would, menu labels are shortened in that language

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to RB-5 (search with ↓/↑, Enter, Esc) and RB-6 (drawer and account menu)

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390, 768, 1024 and 1440 px in RU, ҚАЗ and EN
**Then** no Russian fixed string is left in the header, drawer, account menu or search on ҚАЗ/EN, `npm run i18n:check` passed before the commit, and the console has no errors

### Story 7.5: Home page and video tour note in three languages

As a shopper,
I want the home page in my language, and to know the video is in Russian,
So that the first page I see makes sense to me.

**Acceptance Criteria:**

**Given** fixed strings of `app/(store)/page.tsx` moved to messages, and the static `metadata` of the store layout and home page replaced by `generateMetadata` with `getTranslations("meta")` (AD-13)
**When** the home page renders in RU, ҚАЗ or EN
**Then** headings, text, buttons, the tab title and the description are in that language

**Given** the video tour (UX-DR7)
**When** the language is ҚАЗ or EN
**Then** a note under the video says, in that language, that the video is in Russian; on RU there is no note
**And** the video itself and its file are unchanged

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to RB-7 (the video plays)

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN
**Then** the home page and its tab title are in the active language, the note appears only on ҚАЗ/EN, and the console has no errors

### Story 7.6: Catalog page and product cards in three languages

As a shopper,
I want the catalog's labels and filters in my language,
So that I can browse products comfortably.

**Acceptance Criteria:**

**Given** fixed strings of `app/(store)/catalog/page.tsx`, `ProductCard`, `FavoriteButton` and `ProductArt` moved to `catalog` and `common` messages (headings, counts with ICU plurals, empty state, «Новинка» badge, «от» before a price, favorite labels)
**When** the catalog renders in RU, ҚАЗ or EN
**Then** these strings are in that language and the catalog tab title uses `generateMetadata`
**And** prices still come from `formatPrice` unchanged: ₸, same grouping in every language (AD-8)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to catalog filters, search results on the catalog page and favorites

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN
**Then** catalog labels, plurals and badges are in the active language, product names are still Russian (story 7.13), prices are identical in all three, and the console has no errors

### Story 7.7: Product page, variants, gallery and sticky buy bar in three languages

As a shopper,
I want the product page, weights and grinds in my language,
So that I know exactly what I am buying.

**Acceptance Criteria:**

**Given** `GRINDS` in `lib/types.ts` keeps only values and the labels move to `product.grind.<value>` (AD-7)
**When** `grindLabel` / `variantText` render
**Then** they take a translator or locale and no longer read Russian constants
**And** the weight comes from `product_variants.grams` as `common.weight.g` / `common.weight.kg` (`250 г` / `250 g`, `1 кг` / `1 kg`); the free-text `label` is used only when `grams` is null

**Given** fixed strings of the product page, `ProductBuy`, `AddToCart`, `ProductGallery` (alt text, arrows, «1 / 3» counter) and `StickyBuyBar` moved to `product` messages
**When** the product page renders in RU, ҚАЗ or EN
**Then** all of them are in that language; the admin still shows Russian grind and weight labels (it calls the helpers with `"ru"`)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken: variant choice, price «от», gallery swipe, arrows and ←/→, the sticky buy bar (shows, hides at the footer), and adding to the cart give the same results as before

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN on a coffee product (two weights, grinds) and a tea product
**Then** weights, grinds, buttons, gallery labels and the sticky bar are in the active language, switching language keeps the selected weight and grind, and the console has no errors

### Story 7.8: Cart and checkout form in three languages

As a shopper,
I want the cart and the checkout form in my language,
So that I can place an order without guessing.

**Acceptance Criteria:**

**Given** fixed strings of `app/(store)/cart/page.tsx` and `app/(store)/checkout/page.tsx` moved to `cart` and `checkout` messages (headings, field labels, placeholders, buttons, totals, empty cart, item counts with ICU plurals)
**When** they render in RU, ҚАЗ or EN
**Then** they are in that language; prices and totals are unchanged (₸, `formatPrice`)
**And** weight and grind in cart lines use the helpers from story 7.7
**And** the `zerno-cart` storage key and `cartKey()` are unchanged; carts saved before the release render

**Given** a shopper has typed into the checkout form
**When** they switch language (with the preview cookie)
**Then** the typed values and the cart stay (FR5)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken: lines per weight+grind, quantity changes, totals, price refresh from the database, and the checkout page opening with the cart (no real order is submitted)

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN with two products in the cart
**Then** cart and checkout labels are in the active language, totals are identical in all three, and the console has no errors

### Story 7.9: Sign-in and registration in three languages

As a shopper,
I want to sign in and register in my language, including the error messages,
So that I understand what went wrong when it does.

**Acceptance Criteria:**

**Given** fixed strings of `app/(store)/(auth)/**`, `LoginForm`, `RegisterForm` and `PasswordInput` moved to `auth` messages
**When** the pages render in RU, ҚАЗ or EN
**Then** labels, buttons, links, `aria-label`s and tab titles are in that language

**Given** Supabase Auth errors keep their current mapping by `error.code` (AD-9)
**When** the mapping target becomes an `errors.*` key with params instead of a Russian string
**Then** wrong password, existing email and weak password show in the active language; an unknown code shows a translated generic error, never raw text

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to RB-1: sign-in, registration and the `?next=` redirect

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN, triggering a wrong password and a too-short password
**Then** the pages and the errors are in the active language, sign-in with the test account works, no new user is created, and the console has no errors

### Story 7.10: Account and order pages in three languages

As a signed-in shopper,
I want my orders, favorites and settings in my language,
So that I can follow my orders easily.

**Acceptance Criteria:**

**Given** `ORDER_STATUSES` keeps only values and the labels move to `order.status.<value>`; `formatDate(value, locale)` uses `Intl.DateTimeFormat` with `ru-RU` / `kk-KZ` / `en-GB`, time zone unchanged (AD-7)
**When** the account, favorites, profile, password and `order/[number]` pages render
**Then** all fixed strings, statuses and dates are in the active language

**Given** `account/profile/actions.ts` returns `{ error: { key, params } }` and success keys (AD-9)
**When** the profile or password form returns an error or success
**Then** the message is shown in the active language

**Given** order lines (AD-8)
**When** they are shown
**Then** `order_items.name` and `variant_label` stay the Russian snapshots with `lang="ru"`; only the labels around them are translated; order № 1003 shows 3 910 ₽

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to RB-2 (profile save, password change, «Повторить заказ») and RB-8 (admin statuses still Russian)

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN with a test account
**Then** account and order pages, statuses, dates and messages are in the active language, order lines stay Russian, typed profile input survives a language switch, and the console has no errors

### Story 7.11: Database migration for translations and error codes

As the shop owner,
I want the database to hold Kazakh and English catalog texts and to return order errors as codes,
So that the site can show them in each language without losing anything.

**Acceptance Criteria:**

**Given** the production database has not been touched yet
**When** the story starts
**Then** the backup is made **first** into `backups\zerno-<date>-before-i18n\` (AD-15): data of `categories`, `products`, `product_variants`, `orders`, `order_items`; `create_order.before.sql`; `supabase migration list --remote`; `checks.before.txt` with row counts and `1003 | 3910 | RUB`
**And** none of these files is committed

**Given** `supabase/migrations/20261202000000_i18n.sql` in one `begin … commit`
**When** it is written
**Then** it only adds nullable `categories.name_kk, name_en` and `products.name_kk, name_en, subtitle_kk, subtitle_en, description_kk, description_en`, each with the same length check as its Russian column, with no default and no backfill
**And** it re-creates `create_order` with the same signature and every `message` word for word, adding `DETAIL` codes and the `stock_low` `HINT` JSON from the AD-9 table
**And** a closing `do $$ … $$` block asserts order 1003 is `RUB`/3910, row counts equal `checks.before.txt`, and every new column is null, and rolls back if not

**Given** `rollback-i18n.sql` in the backup folder (not in git)
**When** apply → rollback → compare is run on local PGlite
**Then** after rollback the schema and `create_order` match the backup, and the assertions pass

**Given** the backup and the PGlite test are done
**When** the full migration SQL and the rollback SQL are shown to the user
**Then** nothing is applied to production until the user answers «да»
**And** after «да»: `npx supabase db push --remote --dry-run`, then the push, then the post-checks (order 1003, row counts, `supabase migration list --remote` shows `20261202000000`)

**Given** the migration is applied (no code change is needed in this story)
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken: the current site still reads products, the cart works, and the checkout page opens

**Given** the migration is applied
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN
**Then** every page shows the same content as before the migration, and the console has no errors

### Story 7.12: Order errors translated by code

As a shopper,
I want an error at checkout in my language,
So that I know how to fix my order.

**Acceptance Criteria:**

**Given** `app/(store)/checkout/actions.ts` (AD-9)
**When** `create_order` fails
**Then** `error.details` is mapped to `errors.<camelCase>` (`customerRequired`, `cartEmpty`, `cartTooLarge`, `qtyInvalid`, `productUnavailable`, `grindInvalid`, `stockLow`)
**And** for `stockLow`, `{name}` is the product name looked up by `variant_id` (Russian until story 7.13) and `{stock}` comes from `HINT`
**And** an unknown or missing code gives `errors.orderFailed`; the client-side "prices changed" check gives `errors.priceChanged`
**And** Russian text from the database is never shown on ҚАЗ/EN

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken; the checkout page opens with the cart and a valid form shows no error

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN by triggering errors that do not create an order (a quantity above stock, an empty required field, a cart line edited in `localStorage` to an inactive product)
**Then** each error is in the active language with the right numbers, no order is created, and the console has no errors

### Story 7.13: Catalog content in the active language

As a shopper,
I want product and category names and descriptions in my language when they exist,
So that I can read about the coffee and tea, not only the buttons.

**Acceptance Criteria:**

**Given** `lib/i18n/localized.ts` exports `localized(row, field, locale) → { text, lang }` (AD-5)
**When** the `_kk`/`_en` value is null or blank after trimming
**Then** it returns the Russian value with `lang: "ru"`, and the caller sets `lang` on the element only when it differs from the page locale
**And** it is the only place that implements fallback

**Given** every place that renders catalog text: `lib/navigation.ts` (header, drawer), catalog, `ProductCard`, product page and its `generateMetadata`, the `stockLow` error name
**When** it renders
**Then** it goes through `localized()`; slugs are unchanged

**Given** the cart (AD-10)
**When** `CartItem` gains optional `name_kk`, `name_en`, `grams`, and `refreshCartPrices` also selects them
**Then** cart, checkout, sticky bar and `AddToCart` show the localized name; carts saved without these fields still render, in Russian until the next refresh; the storage key is still `zerno-cart`

**Given** the translation columns are still empty in production
**When** this story is deployed
**Then** every page looks the same as before in all three languages (all names fall back to Russian)
**And** one product's KK/EN values set in local development show correctly, with no `lang="ru"` on translated text

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, including a cart saved before this deploy

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN
**Then** catalog text shows Russian with `lang="ru"` on ҚАЗ/EN (no translations yet), RU has no extra `lang` attributes, and the console has no errors

### Story 7.14: Search across all three languages

As a shopper,
I want search to find a product whatever language I type in,
So that I find it even if its Kazakh text is not filled in yet.

**Acceptance Criteria:**

**Given** `searchFilter` in `lib/search.ts` (AD-6)
**When** a query runs
**Then** one `.or()` covers `name, subtitle, description` and their `_kk` and `_en` versions, independent of the locale
**And** results show through `localized()`; `cleanQuery` is unchanged and lets Kazakh letters through

**Given** the header suggestions and the catalog page
**When** the same query is typed in both
**Then** they return the same products

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken: Russian queries that worked before (by name and by tasting notes) return the same products

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN with a Russian query, a query with ә or қ, and an English query
**Then** results match between header and catalog in each language, «Ничего не найдено» is in the active language, and the console has no errors

### Story 7.15: Admin can enter Kazakh and English texts

As the shop admin,
I want fields for Kazakh and English names and descriptions in the product and category forms,
So that I can add translations without touching the database.

**Acceptance Criteria:**

**Given** `ProductForm` and `CategoryForm` (AD-11)
**When** an admin opens them
**Then** they show optional KK/EN fields (products: name, subtitle, description; categories: name) with Russian labels, and the whole admin stays Russian

**Given** the save actions in `app/admin/(panel)/actions.ts`
**When** a form is saved
**Then** the KK/EN fields are listed explicitly; blank saves as `null`; length limits match the database checks
**And** saving a product never wipes its translations or its variant weights (the stage 6 bug stays fixed)

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to RB-8: open and save a product without changes, and its variants, weights, gallery and «Новинка» flag stay the same

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px with the shopper cookie set to `ru`, `kk` and `en` in turn, opening a product form and a category form and the storefront in each language
**Then** the admin is fully Russian in all three cases, the KK/EN fields are present and empty, the storefront is unchanged, and the console has no errors
**And** entering KK/EN values, saving, clearing them again and the storefront result are tested against the local development database only, so this story makes no production data change

### Story 7.16: Kazakh proofreading file

As the shop owner,
I want every Kazakh string on the site in one spreadsheet,
So that my family and I can proofread it in Excel or Google Sheets.

**Acceptance Criteria:**

**Given** `scripts/kk-review.mjs` and `npm run i18n:kk-review` (AD-16)
**When** it runs
**Then** it writes `docs/kk-review.csv`: UTF-8 with BOM, `;` separator, every field quoted, columns `id;Где;Русский;Қазақша;Замечание`
**And** rows in order: every leaf key of `ru.json` (id = key, `Қазақша` from `kk.json` or empty); `locales.kk.*`; categories and active products as `<table>.<slug>.<field>`, read with the anon key; `--all` adds inactive products when run with admin access
**And** `Где` is a short Russian hint from the script's namespace map ("Корзина, пустая", "Товар: Кения АА, описание")

**Given** the file is generated
**When** it is opened in Excel
**Then** ә ғ қ ң ө ұ ү һ і display correctly and every row is in its own row; it holds no personal data and is committed

**Given** this story is deployed to production (the site code is unchanged; the deploy confirms it)
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN, comparing five random `Қазақша` cells from the file with what the site shows
**Then** they match, empty cells correspond to Russian fallback on the site, and the console has no errors

### Story 7.17: Kazakh and English texts for the catalog

As a shopper,
I want product and category names and descriptions actually translated,
So that ҚАЗ and EN pages are not mostly Russian.

**Acceptance Criteria:**

**Given** draft KK and EN texts for every active category name and every active product name, subtitle and description (natural Kazakh with the correct letters, not literal; EN in plain shop English)
**When** they are prepared
**Then** they are written as a data script of `update … set name_kk = …` by slug, touching only the `_kk` / `_en` columns, within the length checks

**Given** the production database
**When** the data is about to change
**Then** `categories` and `products` are backed up **first** into `backups\zerno-<date>-before-catalog-translations\` with a rollback script that sets the columns back to their backed-up values
**And** the full SQL is shown to the user, and nothing is applied until the user answers «да»
**And** after applying, row counts and order № 1003 are checked, and `npm run i18n:kk-review` is re-run and the updated `docs/kk-review.csv` committed

**Given** this story is applied and deployed
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken: RU product names, descriptions, prices and variants are unchanged, and a product save in the admin keeps the translations

**Given** this story is applied and deployed
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN on the catalog, two product pages, the menu and search
**Then** ҚАЗ and EN show translated catalog text, RU is unchanged, a search by a Kazakh word from a description finds the product, and the console has no errors

### Story 7.18: Apply the owner's Kazakh corrections

As the shop owner,
I want my corrections to the Kazakh text applied exactly,
So that the site reads naturally to Kazakh speakers.

**Acceptance Criteria:**

**Given** the owner returns `docs/kk-review.csv` with changes in `Қазақша` or `Замечание`
**When** the agent reads the file
**Then** each change is applied by `id`: message rows into `messages/kk.json` (one normal commit); catalog rows as a data change
**And** the agent lists every applied change and every row it could not apply (unknown id, unclear remark) for the owner

**Given** catalog rows are changed
**When** the data is about to change
**Then** `categories` and `products` are backed up **first**, the full SQL is shown, and nothing is applied until the user answers «да»

**Given** the corrections are applied and deployed
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken

**Given** the corrections are applied and deployed
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN, opening the place of at least ten corrected strings
**Then** each shows the corrected text, RU and EN are unchanged, the regenerated `docs/kk-review.csv` is committed, and the console has no errors

### Story 7.19: Launch the languages for everyone

As a shopper,
I want to see the language switcher without any special setting,
So that I can actually use the Kazakh and English versions.

**Acceptance Criteria:**

**Given** stories 7.1–7.18 are done and the owner has confirmed the Kazakh proofreading
**When** the preview gate is removed (`switcherVisible()` and the `zerno-preview` check deleted; D-1)
**Then** the switchers in the header and the drawer are shown to every shopper; the first visit is still RU

**Given** the architecture's "Must not break" checklist
**When** it is run in full
**Then** every row passes, including the font check (UX-DR6), «Видео на русском» on ҚАЗ/EN, and no header wrap at 768–1023 px
**And** one real registration is tested on ҚАЗ; deleting that test user afterwards is a database change: back up first, show the SQL, wait for «да»

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site in a fresh browser profile with no cookies
**Then** existing functionality is not broken, and the page opens in RU

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390, 768, 1024 and 1440 px in RU, ҚАЗ and EN, without the preview cookie, switching from the header and the drawer
**Then** every storefront page is in the chosen language, the choice survives a reload, the cart and form input survive a switch, the admin stays Russian, and the console has no errors
**And** `docs/modernization-plan.md` marks stage 7 done with the commit and deployment, and `docs/kk-review.csv` is regenerated

## Epic 8: The footer answers questions before purchase

A shopper at the bottom of any page finds the shop's sections, «Мои заказы», where and when the
shop works, and a language switcher, in their language, with no empty links or fake contacts.

### Story 8.1: New footer with Shop, For customers and Contacts

As a shopper,
I want a footer that lists the shop's sections and where and when it works,
So that I can find my way and answers before I buy.

**Acceptance Criteria:**

**Given** `components/Footer.tsx` replaces the footer in `app/(store)/layout.tsx`, and `lib/site.ts` holds `city: "almaty"` and `hours: { days: "mon-sun", open: "10:00", close: "20:00" }` (AD-14)
**When** the footer renders
**Then** it shows Brand («Зерно.» and the existing tagline), Shop (from `getNavigation()`, the same items and order as the header menu), For customers (only «Мои заказы» → `/account`) and Contacts (only the city and hours, from `footer.city.almaty` and `footer.days.monSun`)
**And** the bottom row has «© 2026 Зерно», the Unsplash credit and `AdminLink` (admins only), all moved from the old footer
**And** there is no email, phone, WhatsApp, social link, icon or placeholder; `hello@zerno.kz` appears nowhere on the site or in the app code; every link opens an existing page

**Given** the layouts (UX-DR8, UX-DR10, UX-DR11)
**When** the page is ≥ 1024 px, 768–1023 px or < 768 px wide
**Then** desktop is the four-column dark grid; tablet has the brand full width over three columns; mobile is left-aligned, Shop | For customers side by side with Contacts under For customers, no accordions, every link at least 44 px tall
**And** colours follow UX-DR8: `bg-ink`, text `paper`, headings `paper/60`, links `paper/80`, focus ring `#e8a87c`; contrast at least 4.5:1

**Given** accessibility (UX-DR12)
**When** the footer is read by a screen reader
**Then** it is a `<footer>` with `<nav>` landmarks for Shop and For customers, contacts in `<address>`, column headings as `<h2>`, and all text, headings and `aria-label`s come from `footer` messages in RU, ҚАЗ and EN

**Given** the product page on mobile (UX-DR13)
**When** the shopper scrolls down to the taller footer
**Then** the sticky buy bar hides as the footer appears and never covers it

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, with extra attention to the admin link (shown only to an admin) and the sticky buy bar

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390, 768, 1024 and 1440 px in RU, ҚАЗ and EN, tabbing through the footer
**Then** columns, city and hours are in the active language, Shop links match the header, focus is visible on every link, and the console has no errors

### Story 8.2: Language switcher in the footer

As a shopper,
I want to change the language at the bottom of the page too,
So that I find it where I expect it on any site.

**Acceptance Criteria:**

**Given** the `segmented` `LanguageSwitcher` from story 7.3 (no new switcher component, AD-3)
**When** the footer renders
**Then** on desktop it sits on the right of the bottom row with the label «Язык» (translated) (UX-DR9); on mobile it is a full-width block before the bottom row (UX-DR11), styled for the dark footer
**And** it follows the same visibility rule as the other switchers (public once story 7.19 is done)

**Given** a shopper picks a language in the footer
**When** the switch completes
**Then** the URL, scroll position, cart and form input stay, and the header, drawer and footer switchers all show the new language

**Given** this story is deployed to production
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken, and the header and drawer switchers still work

**Given** this story is deployed to production
**When** it is checked on the live site through the browser MCP at 390 and 1440 px, switching RU → ҚАЗ → EN → RU from the footer at the bottom of a product page and of the catalog
**Then** the page stays at the footer, everything switches to the chosen language, the choice survives a reload, and the console has no errors
**And** `docs/modernization-plan.md` marks stage 8 done with the commit and deployment

### Story 8.3: Final run of the whole site in three languages

As the shop owner,
I want the whole live site checked end to end in RU, ҚАЗ and EN after stages 7 and 8,
So that I know shoppers can use every part of the shop in any language before I announce it.

**Acceptance Criteria:**

**Given** stories 7.1–7.19, 8.1 and 8.2 are deployed and the languages are public (no preview cookie)
**When** the live site https://zerno-shop.vercel.app is checked through the browser MCP at 390 px and 1440 px, in RU, then ҚАЗ, then EN, in a fresh browser profile
**Then** each of these passes in every language and both widths, with the result recorded per row: home page and video tour (with «Видео на русском» on ҚАЗ/EN); catalog; header search and catalog search with the same results; product page with weight and grind, gallery and sticky buy bar; cart; checkout up to the submit button, **without submitting an order**; registration; sign-in; account (orders, favorites, profile, password, «Повторить заказ»); the footer and all three language switchers; the admin panel, fully Russian
**And** the architecture's "Must not break" checklist passes in full, and the console has no errors on any page checked

**Given** the run finds a defect
**When** the defect is in scope of stages 7–8
**Then** it is fixed as its own commit and deploy, and the affected rows are checked again on the live site in all three languages; a defect outside the scope is listed in the report and not fixed here

**Given** test data created during stages 7–8 (test orders, test users) exists in production
**When** it is about to be removed
**Then** the affected tables are backed up **first** into `backups\zerno-<date>-before-final-cleanup\`, the list of what will be deleted and the full SQL are shown to the user, and nothing is deleted until the user answers «да»
**And** after deletion, order № 1003 still shows 3 910 ₽, the next real order number is still taken from the sequence (no reuse), and real customers' orders and accounts are untouched

**Given** the cleanup is done
**When** the regression baseline RB-1…RB-8 is run on the live site
**Then** existing functionality is not broken

**Given** the cleanup is done
**When** it is checked on the live site through the browser MCP at 390 and 1440 px in RU, ҚАЗ and EN
**Then** the catalog, a product page, the cart and sign-in work as in the run above, no test order or test user is visible in the admin, and the console has no errors

**Given** the run is complete
**When** the final report is written
**Then** it lists, per language and width, what was checked and the result, every defect found and how it was resolved, the deleted test data, and the deferred items from the architecture
**And** `docs/modernization-plan.md` marks «Финал» done with the date, the last commit and the deployment, and the report is given to the user
