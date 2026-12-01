"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { supabase } from "@/lib/session";

export function SignOutButton() {
  const router = useRouter();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="btn-outline btn-sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await supabase().auth.signOut();
          router.replace("/");
          router.refresh();
        })
      }
    >
      {pending ? t("signingOut") : t("signOut")}
    </button>
  );
}
