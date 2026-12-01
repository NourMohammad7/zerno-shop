import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import type { Profile } from "@/lib/types";
import { PasswordForm } from "./PasswordForm";
import { ProfileForm } from "./ProfileForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("profile") };
}

export default async function ProfilePage() {
  const { supabase, user } = await requireUser("/account/profile");
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const profile = data as Profile | null;
  const t = await getTranslations("account");

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="panel p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">{t("deliveryTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("deliveryLead")}</p>
        <ProfileForm
          email={user.email ?? ""}
          profile={{
            full_name: profile?.full_name || String(user.user_metadata?.full_name ?? ""),
            phone: profile?.phone ?? "",
            address: profile?.address ?? "",
          }}
        />
      </section>

      <section className="panel h-fit p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">{t("passwordTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("passwordLead")}</p>
        <PasswordForm />
      </section>
    </div>
  );
}
