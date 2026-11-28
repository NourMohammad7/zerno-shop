"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

export type ProfileState = { ok: boolean; message: string } | null;

export async function updateProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const { supabase, user } = await requireUser("/account/profile");

  const full_name = String(form.get("full_name") ?? "").trim().slice(0, 120);
  const phone = String(form.get("phone") ?? "").trim().slice(0, 40);
  const address = String(form.get("address") ?? "").trim().slice(0, 500);

  if (!full_name) return { ok: false, message: "Укажите имя" };

  const { error } = await supabase.from("profiles").update({ full_name, phone, address }).eq("id", user.id);
  if (error) {
    console.error("profile update failed", error);
    return { ok: false, message: "Не удалось сохранить. Попробуйте ещё раз." };
  }

  // Имя в шапке берётся из метаданных сессии — обновим и их.
  await supabase.auth.updateUser({ data: { full_name } });

  revalidatePath("/account", "layout");
  return { ok: true, message: "Сохранено" };
}
