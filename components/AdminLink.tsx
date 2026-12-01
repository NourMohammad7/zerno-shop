"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useSession } from "@/lib/session";

// Ссылка на админку видна только вошедшему админу; покупатели её не видят.
// Сама админка защищена отдельно: proxy.ts и requireAdmin проверяют роль на сервере.
export function AdminLink({ className = "" }: { className?: string }) {
  const { user } = useSession();
  const t = useTranslations("common");
  if (user?.app_metadata?.role !== "admin") return null;

  return (
    <Link href="/admin" className={className}>
      {t("adminPanel")}
    </Link>
  );
}
