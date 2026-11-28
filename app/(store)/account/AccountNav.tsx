"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/account", label: "Заказы" },
  { href: "/account/favorites", label: "Избранное" },
  { href: "/account/profile", label: "Профиль" },
];

export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-8 flex gap-1 overflow-x-auto border-b border-line">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-3 text-sm font-semibold whitespace-nowrap transition ${
              active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
