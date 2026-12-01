"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/lib/session";

type ErrorKey = "wrongCredentials" | "emailNotConfirmed" | "linkExpired";

export function LoginForm({ next, notice }: { next: string; notice: ErrorKey | null }) {
  // Храним ключ, а не текст: при смене языка сообщение переведётся (AD-9).
  const [error, setError] = useState<ErrorKey | null>(notice);
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const tc = useTranslations("common");
  const [pending, startTransition] = useTransition();

  function submit(form: FormData) {
    setError(null);
    startTransition(async () => {
      const { error } = await supabase().auth.signInWithPassword({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });

      if (error) {
        setError(
          error.code === "email_not_confirmed" ? "emailNotConfirmed" : "wrongCredentials",
        );
        return;
      }

      // Полный переход, а не router.replace: роутер мог закешировать
      // ответ «/account → /login», полученный до входа, и вернуть на вход.
      window.location.assign(next);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        // onSubmit вместо action: React не очищает форму, и почта остаётся после ошибки.
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
      className="mt-8 space-y-5"
    >
      <div>
        <label className="label" htmlFor="email">{t("email")}</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("password")}</label>
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark">
          {te(error)}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>
        {pending ? t("signingIn") : tc("signIn")}
      </button>
    </form>
  );
}
