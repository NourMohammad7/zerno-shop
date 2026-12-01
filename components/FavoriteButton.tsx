"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { favorites, useSession } from "@/lib/session";

type Props = {
  productId: number;
  /** "icon" — круглая кнопка поверх фото, "full" — кнопка с подписью. */
  variant?: "icon" | "full";
  className?: string;
};

export function FavoriteButton({ productId, variant = "icon", className = "" }: Props) {
  const { favorites: ids } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const active = ids.has(productId);
  const t = useTranslations("common");

  async function toggle(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    const ok = await favorites.toggle(productId);
    if (!ok) router.push(`/login?next=${encodeURIComponent(pathname)}`);
    // На странице избранного карточка должна исчезнуть сразу.
    else if (pathname === "/account/favorites") router.refresh();
  }

  const label = active ? t("favoriteRemove") : t("favoriteAdd");
  const heart = (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path
        d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={active}
        className={`btn-outline ${active ? "border-accent text-accent" : ""} ${className}`}
      >
        {heart}
        {active ? t("inFavorites") : t("favoriteAdd")}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-paper/90 shadow-md backdrop-blur transition hover:scale-110 ${
        active ? "text-accent" : "text-ink"
      } ${className}`}
    >
      <span key={String(active)} className={active ? "pop" : ""}>{heart}</span>
    </button>
  );
}
