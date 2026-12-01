import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { safeNext } from "@/lib/safe-next";
import { RegisterForm } from "./RegisterForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("register") };
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNext(next);
  const t = await getTranslations();

  return (
    <>
      <h1 className="font-display text-4xl font-bold">{t("auth.registerTitle")}</h1>
      <p className="mt-2 text-muted">{t("auth.registerLead")}</p>
      <RegisterForm next={target} />
      <p className="mt-8 text-sm text-muted">
        {t("auth.haveAccount")}{" "}
        <Link
          href={`/login${target !== "/account" ? `?next=${encodeURIComponent(target)}` : ""}`}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          {t("common.signIn")}
        </Link>
      </p>
    </>
  );
}
