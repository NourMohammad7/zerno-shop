import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("orderPlaced") };
}

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const t = await getTranslations();

  return (
    <div className="mx-auto max-w-xl px-5 pt-24 text-center">
      <p className="text-xs font-bold tracking-[0.2em] text-leaf uppercase">{t("order.placedKicker")}</p>
      <h1 className="mt-4 font-display text-5xl font-bold">{t("order.thanks")}</h1>
      <p className="mt-5 text-lg text-muted">
        {t.rich("order.placedText", {
          number: number.replace(/\D/g, ""),
          b: (chunks) => <span className="font-bold text-ink tabular-nums">{chunks}</span>,
        })}
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link href="/catalog" className="btn">{t("order.backToCatalog")}</Link>
        <Link href="/account" className="btn-outline">{t("common.myOrders")}</Link>
      </div>
    </div>
  );
}
