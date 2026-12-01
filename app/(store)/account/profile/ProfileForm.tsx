"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { updateProfile } from "./actions";

type Props = {
  email: string;
  profile: { full_name: string; phone: string; address: string };
};

export function ProfileForm({ email, profile }: Props) {
  const [state, action, pending] = useActionState(updateProfile, null);
  const t = useTranslations("account");
  const te = useTranslations("errors");

  return (
    <form action={action} className="mt-6 grid gap-5 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="full_name">{t("name")}</label>
        <input id="full_name" name="full_name" required maxLength={120} defaultValue={profile.full_name} autoComplete="name" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t("phone")}</label>
        <input id="phone" name="phone" type="tel" maxLength={40} defaultValue={profile.phone} autoComplete="tel" placeholder="+7 900 000-00-00" className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="email">{t("email")}</label>
        <input id="email" value={email} readOnly disabled className="input opacity-70" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="address">{t("address")}</label>
        <input id="address" name="address" maxLength={500} defaultValue={profile.address} autoComplete="street-address" className="input" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button className="btn" disabled={pending}>{pending ? t("saving") : t("save")}</button>
        {state && (
          <p role="status" className={`text-sm font-semibold ${state.ok ? "text-leaf" : "text-accent-dark"}`}>
            {state.ok ? t(state.key) : te(state.key)}
          </p>
        )}
      </div>
    </form>
  );
}
