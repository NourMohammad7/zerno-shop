import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("login") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeNext(next);
  const t = await getTranslations("auth");

  return (
    <>
      <h1 className="font-display text-4xl font-bold">{t("loginTitle")}</h1>
      <p className="mt-2 text-muted">{t("loginLead")}</p>
      <LoginForm
        next={target}
        notice={error === "link" ? "linkExpired" : null}
      />
      <p className="mt-8 text-sm text-muted">
        {t("noAccount")}{" "}
        <Link
          href={`/register${target !== "/account" ? `?next=${encodeURIComponent(target)}` : ""}`}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          {t("registerLink")}
        </Link>
      </p>
    </>
  );
}
