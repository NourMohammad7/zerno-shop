// Поиск товаров по названию и вкусовым нотам (подзаголовок и описание).
// Используется подсказками в шапке и страницей каталога, чтобы результаты совпадали.

/** Убирает символы, которые ломают фильтр PostgREST (запятые, скобки, звёздочки и т. п.). */
export function cleanQuery(raw: string) {
  return raw.replace(/[%_*,()\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Условие для .or(): название, подзаголовок (вкусовые ноты) или описание содержат запрос. */
export function searchFilter(raw: string) {
  const q = cleanQuery(raw);
  return `name.ilike.*${q}*,subtitle.ilike.*${q}*,description.ilike.*${q}*`;
}
