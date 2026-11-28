"use client";

import Link from "next/link";
import { useSession } from "@/lib/session";

// Ссылка на админку видна только вошедшему админу; покупатели её не видят.
// Сама админка защищена отдельно: proxy.ts и requireAdmin проверяют роль на сервере.
export function AdminLink({ className = "" }: { className?: string }) {
  const { user } = useSession();
  if (user?.app_metadata?.role !== "admin") return null;

  return (
    <Link href="/admin" className={className}>
      Админ-панель
    </Link>
  );
}
