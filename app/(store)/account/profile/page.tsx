import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import type { Profile } from "@/lib/types";
import { PasswordForm } from "./PasswordForm";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Профиль" };

export default async function ProfilePage() {
  const { supabase, user } = await requireUser("/account/profile");
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const profile = data as Profile | null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="panel p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">Данные для доставки</h2>
        <p className="mt-1 text-sm text-muted">Подставим их при оформлении заказа.</p>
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
        <h2 className="font-display text-2xl font-semibold">Пароль</h2>
        <p className="mt-1 text-sm text-muted">Не короче 8 символов.</p>
        <PasswordForm />
      </section>
    </div>
  );
}
