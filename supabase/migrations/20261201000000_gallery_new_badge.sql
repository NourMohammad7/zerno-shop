-- Галерея товара и бейдж «Новинка».
-- gallery — дополнительные фото к основному (image_url), до 8 штук, только https.
-- is_new — флажок «Новинка» из админки (по дате добавления нельзя: весь стартовый
-- каталог заведён в один день).

begin;

alter table public.products
  add column gallery text[] not null default '{}'
    check (cardinality(gallery) <= 8 and array_to_string(gallery, ' ') ~ '^(https://\S+( |$))*$'),
  add column is_new boolean not null default false;

-- Дополнительные фото: иллюстрации заваривания и сырья (бесплатные снимки Unsplash),
-- файлы лежат в хранилище products/catalog/<slug>-2.jpg и -3.jpg.
update public.products p
set gallery = array[
  'https://jgcrmroabwjcrucknjkr.supabase.co/storage/v1/object/public/products/catalog/' || p.slug || '-2.jpg',
  'https://jgcrmroabwjcrucknjkr.supabase.co/storage/v1/object/public/products/catalog/' || p.slug || '-3.jpg'
]
where p.slug in (
  'ethiopia-yirgacheffe', 'colombia-huila', 'brazil-cerrado', 'kenya-aa', 'decaf-mexico',
  'milk-oolong', 'assam-breakfast', 'sencha', 'v60-dripper'
);

update public.products set is_new = true where slug in ('kenya-aa', 'milk-oolong');

-- Проверки: иначе откат всей миграции.
do $$
begin
  if (select count(*) from public.products where cardinality(gallery) = 2) <> 9 then
    raise exception 'Ожидалось 9 товаров с галереей';
  end if;
  if (select count(*) from public.products where is_new) <> 2 then
    raise exception 'Ожидалось 2 новинки';
  end if;
end;
$$;

commit;
