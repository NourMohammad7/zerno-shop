"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/lib/session";

export function LoginForm({ next, notice }: { next: string; notice: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(notice);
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
          error.code === "email_not_confirmed"
            ? "Сначала подтвердите почту — мы отправили письмо со ссылкой."
            : "Неверная почта или пароль",
        );
        return;
      }

      router.replace(next);
      router.refresh();
    });
  }

  return (
    <form action={submit} className="mt-8 space-y-5">
      <div>
        <label className="label" htmlFor="email">Почта</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Пароль</label>
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent-dark">
          {error}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Входим…" : "Войти"}
      </button>
    </form>
  );
}
