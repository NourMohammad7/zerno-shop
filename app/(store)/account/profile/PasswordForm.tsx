"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/lib/session";

export function PasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  type Result =
    | { ok: true }
    | { ok: false; key: "passwordMin" | "passwordsMismatch" | "samePassword" | "weakPasswordShort" | "passwordChangeFailed" };
  const [result, setResult] = useState<Result | null>(null);
  const t = useTranslations("account");
  const te = useTranslations("errors");
  const [pending, startTransition] = useTransition();

  function submit(form: FormData) {
    const password = String(form.get("password") ?? "");
    if (password.length < 8) return setResult({ ok: false, key: "passwordMin" });
    if (password !== String(form.get("confirm") ?? "")) {
      return setResult({ ok: false, key: "passwordsMismatch" });
    }

    startTransition(async () => {
      const { error } = await supabase().auth.updateUser({ password });
      if (error) {
        setResult({
          ok: false,
          key:
            error.code === "same_password"
              ? "samePassword"
              : error.code === "weak_password"
                ? "weakPasswordShort"
                : "passwordChangeFailed",
        });
        return;
      }
      formRef.current?.reset();
      setResult({ ok: true });
    });
  }

  return (
    <form ref={formRef} action={submit} className="mt-6 space-y-5">
      <div>
        <label className="label" htmlFor="new-password">{t("newPassword")}</label>
        <PasswordInput id="new-password" name="password" required minLength={8} autoComplete="new-password" />
      </div>
      <div>
        <label className="label" htmlFor="new-password-confirm">{t("confirm")}</label>
        <PasswordInput id="new-password-confirm" name="confirm" required autoComplete="new-password" />
      </div>
      <div className="flex items-center gap-4">
        <button className="btn-outline" disabled={pending}>{pending ? t("changing") : t("changePassword")}</button>
        {result && (
          <p role="status" className={`text-sm font-semibold ${result.ok ? "text-leaf" : "text-accent-dark"}`}>
            {result.ok ? t("passwordChanged") : te(result.key)}
          </p>
        )}
      </div>
    </form>
  );
}
