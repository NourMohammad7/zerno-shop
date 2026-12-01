// Поиск товаров по названию и вкусовым нотам (подзаголовок и описание) на всех
// трёх языках, независимо от языка сайта (AD-6): казахский покупатель найдёт
// товар и по-русски, и по-казахски, даже если перевод ещё не заполнен.
// Используется подсказками в шапке и страницей каталога, чтобы результаты совпадали.

/** Убирает символы, которые ломают фильтр PostgREST (запятые, скобки, звёздочки и т. п.). */
export function cleanQuery(raw: string) {
  return raw.replace(/[%_*,()\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

const FIELDS = ["name", "subtitle", "description"] as const;
const COLUMNS = FIELDS.flatMap((f) => [f, `${f}_kk`, `${f}_en`]);

/** Условие для .or(): название, подзаголовок или описание на любом языке содержат запрос. */
export function searchFilter(raw: string) {
  const q = cleanQuery(raw);
  return COLUMNS.map((column) => `${column}.ilike.*${q}*`).join(",");
}
