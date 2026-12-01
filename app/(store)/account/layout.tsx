import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { AccountNav } from "./AccountNav";
import { SignOutButton } from "./SignOutButton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: t("account"), template: `%s — ${t("account")}` },
    robots: { index: false },
  };
}

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const t = await getTranslations("account");
  const name = profile?.full_name || String(user.user_metadata?.full_name ?? "") || user.email;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-accent uppercase">{t("kicker")}</p>
          <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">{t("hello", { name })}</h1>
        </div>
        <SignOutButton />
      </div>

      <AccountNav />

      <div className="mt-8">{children}</div>
    </div>
  );
}
