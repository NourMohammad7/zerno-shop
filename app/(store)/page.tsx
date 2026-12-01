import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { langAttr, localized } from "@/lib/i18n/localized";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/lib/types";

// trim() срезает и невидимый BOM, если он попадёт в переменную окружения.
const CATALOG_PHOTOS = `${process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()}/storage/v1/object/public/products/catalog`;

// Обложки категорий; для новой категории без обложки показывается иллюстрация.
const CATEGORY_ART: Record<string, { art: string; color: string; image?: string }> = {
  coffee: { art: "bag", color: "#b4532a", image: `${CATALOG_PHOTOS}/colombia-huila.jpg` },
  tea: { art: "tin", color: "#3f5b45", image: `${CATALOG_PHOTOS}/sencha.jpg` },
  brewing: { art: "kettle", color: "#4a5560", image: `${CATALOG_PHOTOS}/v60-dripper.jpg` },
  cups: { art: "cup", color: "#c9692f", image: `${CATALOG_PHOTOS}/ceramic-cup.jpg` },
};

const PERKS = ["roast", "delivery", "help"] as const;
const MARQUEE = ["roast", "tea", "delivery", "payment", "help", "ceramics"] as const;

export default async function HomePage() {
  const supabase = await createClient();
  const t = await getTranslations("home");
  const tv = await getTranslations("video");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const [{ data: categories }, { data: featured }, { count: productCount }] = await Promise.all([
    supabase.from("categories").select("*").order("sort"),
    supabase
      .from("products")
      .select("*, categories(slug, name, name_kk, name_en)")
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);

  return (
    <>
      <section className="relative isolate flex min-h-[calc(100svh-4rem)] items-end overflow-hidden bg-ink text-paper md:items-center">
        <Image
          src="/hero-barista.jpg"
          alt={t("heroAlt")}
          fill
          priority
          sizes="100vw"
          className="kenburns -z-20 object-cover object-[30%_center]"
        />
        {/* Затемнение: снизу на телефоне, справа на компьютере — там, где текст. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/75 to-ink/10 md:bg-linear-to-l md:from-ink md:via-ink/80 md:to-transparent"
        />

        <div className="mx-auto w-full max-w-6xl px-5 pt-40 pb-14 md:py-24">
          <div className="md:ml-auto md:max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-paper/20 bg-paper/10 px-3 py-1.5 text-xs font-bold tracking-[0.18em] text-paper uppercase backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              {t("badge")}
            </p>
            <h1 className="mt-6 font-display text-5xl leading-[1.04] font-bold tracking-tight md:text-7xl">
              {t.rich("title", {
                accent: (chunks) => (
                  <span className="text-[#e8a87c] italic">
                    <span className="shimmer pr-[0.1em] whitespace-nowrap" style={{ "--shine": "#fff4e6" } as React.CSSProperties}>
                      {chunks}
                    </span>
                  </span>
                ),
              })}
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-paper/80">
              {t("lead")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/catalog" className="btn group/btn bg-accent hover:bg-paper hover:text-ink">
                {t("toCatalog")}
                <span className="transition-transform group-hover/btn:translate-x-1">→</span>
              </Link>
              <Link
                href="/catalog?category=coffee"
                className="btn-outline border-paper/40 text-paper hover:border-paper hover:bg-paper/10"
              >
                {t("chooseCoffee")}
              </Link>
            </div>
            <dl className="mt-10 flex gap-8 text-sm">
              {[
                [String(productCount ?? 0), t("statProducts")],
                ["1–3", t("statDelivery")],
                ["10", t("statRoast")],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-display text-3xl font-bold">{value}</dt>
                  <dd className="mt-1 max-w-[8rem] text-paper/70">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-ink bg-ink py-3.5 text-paper" aria-hidden>
        <div className="marquee flex w-max">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {MARQUEE.map((key) => t(`marquee.${key}`)).map((text) => (
                <span key={text} className="flex items-center gap-8 px-4 font-display text-lg whitespace-nowrap">
                  {text}
                  <span className="text-accent">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-5 pt-16 pb-12">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {((categories ?? []) as Category[]).map((category) => {
            const look = CATEGORY_ART[category.slug] ?? { art: "bag", color: "#b4532a" };
            const name = localized(category, "name", locale);
            return (
              <Link
                key={category.id}
                href={`/catalog?category=${category.slug}`}
                className="panel group flex items-center gap-3 p-3 transition duration-300 hover:-translate-y-1 hover:border-ink hover:shadow-lg hover:shadow-ink/10"
              >
                <ProductArt
                  art={look.art}
                  color={look.color}
                  imageUrl={look.image}
                  name={name.text}
                  className="w-16 shrink-0 rounded-xl"
                />
                <span lang={langAttr(name.lang, locale)} className="font-semibold group-hover:text-accent">{name.text}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-bold md:text-4xl">{t("weekPick")}</h2>
          <Link href="/catalog" className="text-sm font-semibold text-accent underline underline-offset-4">
            {tc("allCatalog")}
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
          {((featured ?? []) as Product[]).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section id="tour" className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-accent uppercase">{tv("kicker")}</p>
            <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">{tv("title")}</h2>
            <p className="mt-4 leading-relaxed text-muted">{tv("text")}</p>
            <Link href="/register" className="btn mt-6">{tc("createAccount")}</Link>
          </div>
          <figure>
          <video
            controls
            playsInline
            preload="none"
            poster="/video/zerno-tour-poster.jpg"
            className="aspect-video w-full rounded-3xl border border-line bg-ink shadow-2xl shadow-ink/15"
          >
            <source src="/video/zerno-tour.mp4" type="video/mp4" />
            {tv("unsupported")}{" "}
            <a href="/video/zerno-tour.mp4">{tv("download")}</a>
          </video>
          {/* Ролик озвучен по-русски: на ҚАЗ и EN предупреждаем об этом (UX-DR7). */}
          {locale !== "ru" && (
            <figcaption className="mt-3 flex items-center gap-2 text-sm text-muted">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16.5v.5" strokeLinecap="round" />
              </svg>
              {tv("inRussian")}
            </figcaption>
          )}
          </figure>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-4 md:grid-cols-3">
          {PERKS.map((key) => ({ title: t(`perks.${key}Title`), text: t(`perks.${key}Text`) })).map((perk) => (
            <div
              key={perk.title}
              className="panel p-6 transition duration-300 hover:-translate-y-1 hover:border-accent/50"
            >
              <h3 className="font-display text-xl font-semibold">{perk.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{perk.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
