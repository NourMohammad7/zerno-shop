import type { Metadata } from "next";
import Link from "next/link";
import { safeNext } from "@/lib/safe-next";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Регистрация" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNext(next);

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Создать аккаунт</h1>
      <p className="mt-2 text-muted">Минута — и заказы, избранное и адрес всегда под рукой.</p>
      <RegisterForm next={target} />
      <p className="mt-8 text-sm text-muted">
        Уже есть аккаунт?{" "}
        <Link
          href={`/login${target !== "/account" ? `?next=${encodeURIComponent(target)}` : ""}`}
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          Войти
        </Link>
      </p>
    </>
  );
}
