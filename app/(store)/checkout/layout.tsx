import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Страница клиентская, поэтому заголовок вкладки задаёт layout (AD-13).
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("checkout") };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
