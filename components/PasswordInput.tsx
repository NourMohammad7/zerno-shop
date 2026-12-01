"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "className">;

export function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);
  const t = useTranslations("common");

  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className="input pr-24" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-3 my-auto h-fit cursor-pointer text-xs font-semibold text-muted hover:text-ink"
      >
        {visible ? t("hide") : t("show")}
      </button>
    </div>
  );
}
