-- Этап 7: казахские и английские тексты каталога (AD-5, AD-15).
-- Миграция только ДОБАВЛЯЕТ пустые колонки: ни одна строка не меняется,
-- старый код сайта продолжает работать. Русские колонки остаются источником.
-- Функция create_order не пересоздаётся: ошибки оформления сайт переводит
-- по тексту сообщения (см. app/(store)/checkout/errors.ts).

begin;

alter table public.categories
  add column name_kk text check (name_kk is null or char_length(name_kk) <= 80),
  add column name_en text check (name_en is null or char_length(name_en) <= 80);

alter table public.products
  add column name_kk text check (name_kk is null or char_length(name_kk) <= 120),
  add column name_en text check (name_en is null or char_length(name_en) <= 120),
  add column subtitle_kk text check (subtitle_kk is null or char_length(subtitle_kk) <= 200),
  add column subtitle_en text check (subtitle_en is null or char_length(subtitle_en) <= 200),
  add column description_kk text check (description_kk is null or char_length(description_kk) <= 5000),
  add column description_en text check (description_en is null or char_length(description_en) <= 5000);

-- Проверки: данные не изменились (значения из checks.before на 2026-12-02).
do $$
begin
  if not exists (select 1 from public.orders where number = 1003 and total = 3910 and currency = 'RUB') then
    raise exception 'Заказ № 1003 изменился — проверьте';
  end if;
  if (select count(*) from public.categories) <> 4
     or (select count(*) from public.products) <> 14
     or (select count(*) from public.product_variants) <> 19
     or (select count(*) from public.orders) <> 1
     or (select count(*) from public.order_items) <> 2 then
    raise exception 'Число строк изменилось — проверьте';
  end if;
  if exists (select 1 from public.categories where name_kk is not null or name_en is not null)
     or exists (select 1 from public.products
                where coalesce(name_kk, name_en, subtitle_kk, subtitle_en, description_kk, description_en) is not null) then
    raise exception 'Новые колонки должны быть пустыми';
  end if;
end $$;

commit;
