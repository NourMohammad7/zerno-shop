import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountNav } from "./AccountNav";
import { SignOutButton } from "./SignOutButton";

export const metadata: Metadata = {
  title: { default: "Личный кабинет", template: "%s — Личный кабинет" },
  robots: { index: false },
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const name = profile?.full_name || String(user.user_metadata?.full_name ?? "") || user.email;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-accent uppercase">Личный кабинет</p>
          <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">Привет, {name}</h1>
        </div>
        <SignOutButton />
      </div>

      <AccountNav />

      <div className="mt-8">{children}</div>
    </div>
  );
}
