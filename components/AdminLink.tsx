"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useSession } from "@/lib/session";

// Ссылка на админку видна только вошедшему админу; покупатели её не видят.
// Сама админка защищена отдельно: proxy.ts и requireAdmin проверяют роль на сервере.
// withDot — с точкой-разделителем перед ссылкой (нижняя строка футера).
export function AdminLink({ className = "", withDot = false }: { className?: string; withDot?: boolean }) {
  const { user } = useSession();
  const t = useTranslations("common");
  if (user?.app_metadata?.role !== "admin") return null;

  return (
    <>
      {withDot && <span aria-hidden>·</span>}
      <Link href="/admin" className={className}>
        {t("adminPanel")}
      </Link>
    </>
  );
}
