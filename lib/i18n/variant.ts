// Подписи фасовки на языке покупателя (AD-7). Вес — из product_variants.grams
// через common.weight.g / common.weight.kg; свободная подпись label — только
// если граммов нет. Помол переводится по коду через product.grind.<код>.

type WeightTranslate = (key: "g" | "kg", values: { n: number }) => string;

/** «250 г» / «250 g», «1 кг» / «1 kg»; без граммов — подпись из базы как есть. */
export function weightText(
  grams: number | null | undefined,
  label: string | null | undefined,
  t: WeightTranslate,
): string | null {
  if (grams && grams > 0) return grams >= 1000 ? t("kg", { n: grams / 1000 }) : t("g", { n: grams });
  return label || null;
}

/** «1 кг · Эспрессо» — части через точку; пустые пропускаются. */
export function joinVariant(...parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" · ");
}
