"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { supabase } from "@/lib/session";

export function SignOutButton() {
  const router = useRouter();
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
      {pending ? "Выходим…" : "Выйти"}
    </button>
  );
}
