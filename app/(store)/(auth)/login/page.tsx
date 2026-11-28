import type { Metadata } from "next";
import Link from "next/link";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Вход" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeNext(next);

  return (
    <>
      <h1 className="font-display text-4xl font-bold">С возвращением</h1>
      <p className="mt-2 text-muted">Войдите, чтобы видеть заказы и избранное.</p>
      <LoginForm
        next={target}
        notice={error === "link" ? "Ссылка устарела или уже использована. Попробуйте войти." : null}
      />
      <p className="mt-8 text-sm text-muted">
        Ещё нет аккаунта?{" "}
        <Link
          href={`/register${target !== "/account" ? `?next=${encodeURIComponent(target)}` : ""}`}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          Зарегистрироваться
        </Link>
      </p>
    </>
  );
}
