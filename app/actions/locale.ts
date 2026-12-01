"use server";

import { cookies } from "next/headers";
import { isLocale } from "@/lib/i18n/locales";

export async function setLocale(locale: unknown): Promise<void> {
  if (!isLocale(locale)) return;
  (await cookies()).set("NEXT_LOCALE", locale, {
    maxAge: 31536000,
    sameSite: "lax",
    path: "/",
    httpOnly: false,
  });
}
