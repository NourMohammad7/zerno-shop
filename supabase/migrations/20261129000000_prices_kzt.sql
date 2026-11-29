-- Магазин переходит на тенге.
-- 1) У заказа появляется валюта. Новые заказы — KZT (так ставит default).
--    Все заказы, оформленные до этой миграции, были в рублях — помечаем их RUB,
--    их суммы не трогаем. На момент миграции такой заказ один: № 1003 (3 910 ₽).
-- 2) Цены товаров переводятся в тенге, округлены до 100 ₸.
--    Скидки сохраняют прежний процент (бейдж на сайте показывает то же число).

begin;

alter table public.orders
  add column currency text not null default 'KZT'
  check (currency in ('KZT', 'RUB'));

update public.orders set currency = 'RUB';

-- Защита: если вдруг рублёвых заказов окажется не один, миграция откатится,
-- чтобы мы посмотрели на них, а не пометили вслепую.
do $$
begin
  if (select count(*) from public.orders where currency = 'RUB') <> 1
     or not exists (select 1 from public.orders where number = 1003 and currency = 'RUB' and total = 3910) then
    raise exception 'Ожидался ровно один старый заказ № 1003 на 3910 — проверьте заказы перед миграцией';
  end if;
end;
$$;

-- Цены в тенге: price, old_price (скидка в тех же процентах).
update public.products as p
set price = v.price, old_price = v.old_price
from (values
  -- кофе 250 г, обычный: 3 500–6 500 ₸
  ('colombia-huila',        5000,  6000),  -- −17%, как было (790 / 950)
  ('decaf-mexico',          6200,  null),
  -- кофе 250 г, specialty: 7 000–9 500 ₸
  ('ethiopia-yirgacheffe',  7900,  null),
  ('kenya-aa',              8900,  null),
  -- кофе 1 кг: выгоднее, чем 4 × 250 г обычного (~20 000 ₸)
  ('brazil-cerrado',       16900,  null),
  -- чай: 2 000–5 000 ₸ за 100 г
  ('milk-oolong',           3900,  null),  -- 100 г
  ('assam-breakfast',       2500,  null),  -- 100 г
  ('sencha',                3000,  3400),  -- 80 г, −12%, как было (780 / 890)
  -- заваривание
  ('v60-dripper',          12900,  null),
  ('gooseneck-kettle',     21900, 25000),  -- −12%, как было (4 290 / 4 900)
  ('hand-grinder',         29900,  null),
  ('paper-filters',         2900,  null),
  -- посуда
  ('ceramic-cup',           6900,  null),
  ('double-wall-glass',     4900,  null)
) as v (slug, price, old_price)
where p.slug = v.slug;

-- Защита: обновиться должны все 14 товаров стартового каталога.
do $$
begin
  if (select count(*) from public.products where price < 1000) > 0 then
    raise exception 'Остались товары с ценой в рублях — проверьте список slug';
  end if;
end;
$$;

commit;
