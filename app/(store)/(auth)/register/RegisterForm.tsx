"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/lib/session";

const MIN_PASSWORD = 8;

function strength(password: string) {
  let score = 0;
  if (password.length >= MIN_PASSWORD) score++;
  if (password.length >= 12) score++;
  if (/[a-zа-яё]/.test(password) && /[A-ZА-ЯЁ]/.test(password)) score++;
  if (/\d/.test(password) && /[^\p{L}\d]/u.test(password)) score++;
  return score;
}

const LEVELS = ["s0", "s1", "s2", "s3", "s4"] as const;

type ErrorKey =
  | "passwordsMismatch"
  | "userExists"
  | "weakPassword"
  | "rateLimit"
  | "registerFailed"
  | "passwordTooShort";

export function RegisterForm({ next }: { next: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ErrorKey | null>(null);
  const t = useTranslations("auth");
  const te = useTranslations("errors");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const score = password ? strength(password) : 0;

  function submit(form: FormData) {
    setError(null);
    const email = String(form.get("email") ?? "").trim();
    const name = String(form.get("name") ?? "").trim();

    if (password.length < MIN_PASSWORD) {
      setError("passwordTooShort");
      return;
    }
    if (password !== String(form.get("confirm") ?? "")) {
      setError("passwordsMismatch");
      return;
    }

    startTransition(async () => {
      const { data, error } = await supabase().auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });

      if (error) {
        setError(
          error.code === "user_already_exists"
            ? "userExists"
            : error.code === "weak_password"
              ? "weakPassword"
              : error.code === "over_email_send_rate_limit"
                ? "rateLimit"
                : "registerFailed",
        );
        return;
      }

      // Если в Supabase включено подтверждение почты, сессии ещё нет — ждём письма.
      if (!data.session) {
        setSentTo(email);
        return;
      }

      // Полный переход: роутер мог закешировать редирект на вход, полученный до регистрации.
      window.location.assign(next);
    });
  }

  if (sentTo) {
    return (
      <div className="mt-8 rounded-2xl border border-leaf/30 bg-leaf/10 p-6">
        <p className="font-display text-2xl font-semibold text-leaf">{t("checkEmailTitle")}</p>
        <p className="mt-2 text-sm leading-relaxed">
          {t.rich("checkEmailText", { email: sentTo, b: (chunks) => <b>{chunks}</b> })}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        // onSubmit вместо action: React не очищает форму, и введённое остаётся после ошибки.
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
      className="mt-8 space-y-5"
    >
      <div>
        <label className="label" htmlFor="name">{t("nameLabel")}</label>
        <input id="name" name="name" required maxLength={120} autoComplete="name" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">{t("email")}</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="password">{t("password")}</label>
          <PasswordInput
            id="password"
            name="password"
            required
            minLength={MIN_PASSWORD}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="confirm">{t("confirm")}</label>
          <PasswordInput id="confirm" name="confirm" required autoComplete="new-password" />
        </div>
      </div>

      {password && (
        <div aria-live="polite">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  i <= score ? (score >= 3 ? "bg-leaf" : "bg-accent") : "bg-line"
                }`}
              />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">{t(`strength.${LEVELS[score]}`)}</p>
        </div>
      )}

      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" required className="mt-0.5 h-4 w-4 accent-accent" />
        <span>{t("consent")}</span>
      </label>

      {error && (
        <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark">
          {te(error, { min: MIN_PASSWORD })}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>
        {pending ? t("creating") : t("registerLink")}
      </button>
    </form>
  );
}
