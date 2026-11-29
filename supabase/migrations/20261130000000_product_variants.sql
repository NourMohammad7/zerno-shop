-- Варианты товара: вес (у каждого своя цена, старая цена и остаток) и помол (цену не меняет).
-- Цена «от», скидка и остаток самого товара теперь считаются из вариантов триггером.
-- Старые позиции заказов (№ 1003) остаются без варианта и помола.

begin;

-- 1. Варианты ------------------------------------------------------------------

create table public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  label text check (label is null or char_length(label) between 1 and 40),  -- «250 г», «1 кг»; null — без подписи
  grams int check (grams is null or grams > 0),
  price int not null check (price >= 0),
  old_price int check (old_price is null or old_price >= 0),
  stock int not null default 0 check (stock >= 0),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, label)
);

create index on public.product_variants (product_id, sort);

alter table public.product_variants enable row level security;
grant select on public.product_variants to anon, authenticated;
grant insert, update, delete on public.product_variants to authenticated;

create policy "variants: read with product" on public.product_variants for select
  using (exists (
    select 1 from public.products p where p.id = product_id and (p.is_active or public.is_admin())
  ));
create policy "variants: admin write" on public.product_variants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 2. Помол и число вариантов у товара -----------------------------------------------

alter table public.products
  add column grind_options text[]
    check (grind_options is null or grind_options <@ array['beans', 'espresso', 'filter', 'turka']),
  add column variants_count int not null default 1;

-- 3. Вариант и помол в позиции заказа (снимок на момент покупки) ----------------------

alter table public.order_items
  add column variant_id bigint references public.product_variants (id) on delete set null,
  add column variant_label text,
  add column grind text check (grind is null or grind in ('beans', 'espresso', 'filter', 'turka'));

-- 4. Цена «от», старая цена, остаток и число вариантов товара — из вариантов ---------

create or replace function public.sync_product_from_variants() returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product bigint := coalesce(new.product_id, old.product_id);
begin
  update public.products p
  set price = coalesce(s.price, p.price),
      old_price = s.old_price,
      stock = coalesce(s.stock, 0),
      variants_count = s.n
  from (
    select min(price) as price,
           (array_agg(old_price order by price, sort, id))[1] as old_price,
           sum(stock)::int as stock,
           count(*)::int as n
    from public.product_variants
    where product_id = v_product
  ) s
  where p.id = v_product;
  return null;
end;
$$;

create trigger product_variants_sync
after insert or update or delete on public.product_variants
for each row execute function public.sync_product_from_variants();

-- 5. Данные ------------------------------------------------------------------------
-- Текущая фасовка каждого товара становится его вариантом с текущим остатком;
-- у кофе добавляется вторая фасовка. 1 кг выгоднее, чем 4 × 250 г.

insert into public.product_variants (product_id, label, grams, price, old_price, stock, sort)
select p.id, v.label, v.grams, v.price, v.old_price, coalesce(v.stock, p.stock), v.sort
from (values
  ('ethiopia-yirgacheffe', '250 г',  250,  7900, null::int, null::int, 0),  -- 4 × 250 г = 31 600
  ('ethiopia-yirgacheffe', '1 кг',  1000, 27900, null,        10,      1),
  ('colombia-huila',       '250 г',  250,  5000, 6000,      null,      0),  -- −17%, как было
  ('colombia-huila',       '1 кг',  1000, 17900, null,        12,      1),  -- 4 × 250 г = 20 000
  ('brazil-cerrado',       '250 г',  250,  4900, null,        30,      0),
  ('brazil-cerrado',       '1 кг',  1000, 16900, null,      null,      1),  -- 4 × 250 г = 19 600
  ('kenya-aa',             '250 г',  250,  8900, null,      null,      0),
  ('kenya-aa',             '1 кг',  1000, 31900, null,         6,      1),  -- 4 × 250 г = 35 600
  ('decaf-mexico',         '250 г',  250,  6200, null,      null,      0),
  ('decaf-mexico',         '1 кг',  1000, 21900, null,         8,      1),  -- 4 × 250 г = 24 800
  ('milk-oolong',          '100 г',  100,  3900, null,      null,      0),
  ('assam-breakfast',      '100 г',  100,  2500, null,      null,      0),
  ('sencha',               '80 г',    80,  3000, 3400,      null,      0),
  ('v60-dripper',          null,    null, 12900, null,      null,      0),
  ('gooseneck-kettle',     null,    null, 21900, 25000,     null,      0),
  ('hand-grinder',         null,    null, 29900, null,      null,      0),
  ('paper-filters',        null,    null,  2900, null,      null,      0),
  ('ceramic-cup',          null,    null,  6900, null,      null,      0),
  ('double-wall-glass',    null,    null,  4900, null,      null,      0)
) as v (slug, label, grams, price, old_price, stock, sort)
join public.products p on p.slug = v.slug;

-- Помол есть только у кофе; первый в списке — по умолчанию.
update public.products p
set grind_options = array['beans', 'espresso', 'filter', 'turka']
from public.categories c
where c.id = p.category_id and c.slug = 'coffee';

-- Вес у кофе теперь выбирается вариантом — убираем его из подзаголовка.
update public.products p
set subtitle = regexp_replace(p.subtitle, '\s*·\s*\d+\s*(г|кг)\s*$', '')
from public.categories c
where c.id = p.category_id and c.slug = 'coffee';

-- 6. Оформление заказа по вариантам ---------------------------------------------------
-- Позиция: { variant_id, qty, grind }. Старый формат { id, qty } (открытая вкладка
-- со старым кодом) тоже принимается: берётся первый вариант товара.

create or replace function public.create_order(
  p_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_comment text,
  p_items jsonb
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_number bigint;
  v_total int := 0;
  v_item record;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_grind text;
begin
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' or coalesce(trim(p_address), '') = '' then
    raise exception 'Укажите имя, телефон и адрес доставки';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Корзина пуста';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Слишком много позиций в заказе';
  end if;

  insert into public.orders (customer_name, phone, email, address, comment, user_id)
  values (trim(p_name), trim(p_phone), nullif(trim(p_email), ''), trim(p_address), nullif(trim(p_comment), ''), auth.uid())
  returning id, number into v_order_id, v_number;

  for v_item in
    with raw as (
      select
        coalesce(
          (e ->> 'variant_id')::bigint,
          (select pv.id from public.product_variants pv
           where pv.product_id = (e ->> 'id')::bigint
           order by pv.sort, pv.id limit 1)
        ) as variant_id,
        nullif(e ->> 'grind', '') as grind,
        (e ->> 'qty')::int as qty
      from jsonb_array_elements(p_items) e
    )
    select variant_id, grind, sum(qty)::int as qty
    from raw
    group by variant_id, grind
    order by variant_id, grind
  loop
    if v_item.variant_id is null or v_item.qty is null or v_item.qty < 1 or v_item.qty > 99 then
      raise exception 'Некорректное количество товара';
    end if;

    select * into v_variant from public.product_variants where id = v_item.variant_id for update;
    if not found then
      raise exception 'Один из товаров больше не продаётся. Обновите корзину';
    end if;
    select * into v_product from public.products where id = v_variant.product_id and is_active;
    if not found then
      raise exception 'Один из товаров больше не продаётся. Обновите корзину';
    end if;

    if v_product.grind_options is null then
      v_grind := null;
    else
      v_grind := coalesce(v_item.grind, v_product.grind_options[1]);
      if not (v_grind = any (v_product.grind_options)) then
        raise exception 'Неизвестный вариант помола';
      end if;
    end if;

    if v_variant.stock < v_item.qty then
      raise exception 'Товара «%» осталось только % шт.',
        v_product.name || coalesce(', ' || v_variant.label, ''), v_variant.stock;
    end if;

    update public.product_variants set stock = stock - v_item.qty where id = v_variant.id;

    insert into public.order_items (order_id, product_id, variant_id, variant_label, grind, name, price, qty)
    values (v_order_id, v_product.id, v_variant.id, v_variant.label, v_grind, v_product.name, v_variant.price, v_item.qty);

    v_total := v_total + v_variant.price * v_item.qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_number;
end;
$$;

-- 7. Отмена заказа возвращает товар на склад варианта (старые позиции — в первый вариант).

create or replace function public.orders_restock() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.product_variants v
    set stock = v.stock + s.qty
    from (
      select coalesce(i.variant_id,
               (select pv.id from public.product_variants pv
                where pv.product_id = i.product_id order by pv.sort, pv.id limit 1)) as variant_id,
             sum(i.qty)::int as qty
      from public.order_items i
      where i.order_id = new.id
      group by 1
    ) s
    where v.id = s.variant_id;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    update public.product_variants v
    set stock = greatest(v.stock - s.qty, 0)
    from (
      select coalesce(i.variant_id,
               (select pv.id from public.product_variants pv
                where pv.product_id = i.product_id order by pv.sort, pv.id limit 1)) as variant_id,
             sum(i.qty)::int as qty
      from public.order_items i
      where i.order_id = new.id
      group by 1
    ) s
    where v.id = s.variant_id;
  end if;
  return new;
end;
$$;

-- 8. Проверки: если что-то не так — откат всей миграции. -------------------------------

do $$
begin
  if exists (select 1 from public.products p
             where not exists (select 1 from public.product_variants v where v.product_id = p.id)) then
    raise exception 'У какого-то товара не появилось вариантов — проверьте список slug';
  end if;
  if (select count(*) from public.product_variants) <> 19 then
    raise exception 'Ожидалось 19 вариантов';
  end if;
  if exists (select 1 from public.products p
             where p.price <> (select min(price) from public.product_variants v where v.product_id = p.id)
                or p.stock <> (select sum(stock) from public.product_variants v where v.product_id = p.id)) then
    raise exception 'Цена «от» или остаток товара не совпали с вариантами';
  end if;
  if not exists (select 1 from public.orders where number = 1003 and total = 3910 and currency = 'RUB') then
    raise exception 'Заказ № 1003 изменился — проверьте';
  end if;
end;
$$;

commit;
