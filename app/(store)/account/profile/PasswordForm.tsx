"use client";

import { useRef, useState, useTransition } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/lib/session";

export function PasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(form: FormData) {
    const password = String(form.get("password") ?? "");
    if (password.length < 8) return setResult({ ok: false, message: "Не короче 8 символов" });
    if (password !== String(form.get("confirm") ?? "")) {
      return setResult({ ok: false, message: "Пароли не совпадают" });
    }

    startTransition(async () => {
      const { error } = await supabase().auth.updateUser({ password });
      if (error) {
        setResult({
          ok: false,
          message:
            error.code === "same_password"
              ? "Новый пароль совпадает со старым"
              : error.code === "weak_password"
                ? "Пароль слишком простой"
                : "Не удалось сменить пароль",
        });
        return;
      }
      formRef.current?.reset();
      setResult({ ok: true, message: "Пароль изменён" });
    });
  }

  return (
    <form ref={formRef} action={submit} className="mt-6 space-y-5">
      <div>
        <label className="label" htmlFor="new-password">Новый пароль</label>
        <PasswordInput id="new-password" name="password" required minLength={8} autoComplete="new-password" />
      </div>
      <div>
        <label className="label" htmlFor="new-password-confirm">Ещё раз</label>
        <PasswordInput id="new-password-confirm" name="confirm" required autoComplete="new-password" />
      </div>
      <div className="flex items-center gap-4">
        <button className="btn-outline" disabled={pending}>{pending ? "Меняем…" : "Сменить пароль"}</button>
        {result && (
          <p role="status" className={`text-sm font-semibold ${result.ok ? "text-leaf" : "text-accent-dark"}`}>
            {result.message}
          </p>
        )}
      </div>
    </form>
  );
}
