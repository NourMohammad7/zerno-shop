"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

// Ключ сообщения вместо текста — клиент переведёт его на язык покупателя (AD-9).
export type ProfileState = { ok: true; key: "saved" } | { ok: false; key: "nameRequired" | "saveFailed" } | null;

export async function updateProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const { supabase, user } = await requireUser("/account/profile");

  const full_name = String(form.get("full_name") ?? "").trim().slice(0, 120);
  const phone = String(form.get("phone") ?? "").trim().slice(0, 40);
  const address = String(form.get("address") ?? "").trim().slice(0, 500);

  if (!full_name) return { ok: false, key: "nameRequired" };

  const { error } = await supabase.from("profiles").update({ full_name, phone, address }).eq("id", user.id);
  if (error) {
    console.error("profile update failed", error);
    return { ok: false, key: "saveFailed" };
  }

  // Имя в шапке берётся из метаданных сессии — обновим и их.
  await supabase.auth.updateUser({ data: { full_name } });

  revalidatePath("/account", "layout");
  return { ok: true, key: "saved" };
}
