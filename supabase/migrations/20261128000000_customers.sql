-- Покупатели: профиль, заказы в личном кабинете, избранное.

-- Профиль ----------------------------------------------------------------
-- Создаётся автоматически при регистрации; данные подставляются в оформление заказа.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  address text not null default '' check (char_length(address) <= 500),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, update on public.profiles to authenticated;

create policy "profiles: own read" on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "profiles: own update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.handle_new_user() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Профили для тех, кто зарегистрировался раньше (например, админ).
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Заказы покупателя -------------------------------------------------------

alter table public.orders
  add column user_id uuid references auth.users (id) on delete set null;

create index on public.orders (user_id, created_at desc);

create policy "orders: own read" on public.orders for select to authenticated
  using (user_id = auth.uid());
create policy "order_items: own read" on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
  ));

-- create_order теперь привязывает заказ к вошедшему покупателю (гостю — null).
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
  v_product public.products%rowtype;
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
    select (e ->> 'id')::bigint as id, sum((e ->> 'qty')::int)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if v_item.id is null or v_item.qty is null or v_item.qty < 1 or v_item.qty > 99 then
      raise exception 'Некорректное количество товара';
    end if;

    select * into v_product from public.products
    where id = v_item.id and is_active
    for update;

    if not found then
      raise exception 'Один из товаров больше не продаётся. Обновите корзину';
    end if;
    if v_product.stock < v_item.qty then
      raise exception 'Товара «%» осталось только % шт.', v_product.name, v_product.stock;
    end if;

    update public.products set stock = stock - v_item.qty where id = v_product.id;

    insert into public.order_items (order_id, product_id, name, price, qty)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_item.qty);

    v_total := v_total + v_product.price * v_item.qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_number;
end;
$$;

-- Избранное -----------------------------------------------------------------

create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.favorites enable row level security;
grant select, insert, delete on public.favorites to authenticated;

create policy "favorites: own" on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
