-- Казахские и английские тексты каталога (история 7.17). Данные, не миграция.
-- Меняет только колонки *_kk / *_en по slug; русские тексты, цены и фасовки не трогает.
-- Бэкап и откат: backups\zerno-2026-12-02-before-catalog-translations\ (не в git).
-- Казахский — черновик для вычитки владельцем (docs/kk-review.csv).

begin;

do $$
declare
  ru_before text := (select md5(string_agg(name || subtitle || description, '|' order by id)) from public.products);
  cat_before text := (select md5(string_agg(name, '|' order by id)) from public.categories);
  n int;
begin
  update public.categories c set name_kk = v.kk, name_en = v.en
  from (values
    ('coffee',  'Дәнді кофе',  'Coffee beans'),
    ('tea',     'Шай',          'Tea'),
    ('brewing', 'Демдеу',       'Brewing'),
    ('cups',    'Ыдыс-аяқ',     'Cups & glasses')
  ) as v(slug, kk, en)
  where c.slug = v.slug;
  get diagnostics n = row_count;
  if n <> 4 then raise exception 'categories: ожидалось 4 строки, обновлено %', n; end if;

  update public.products p set
    name_kk = v.name_kk, name_en = v.name_en,
    subtitle_kk = v.subtitle_kk, subtitle_en = v.subtitle_en,
    description_kk = v.description_kk, description_en = v.description_en
  from (values
    ('ethiopia-yirgacheffe',
     'Эфиопия Иргачеффе', 'Ethiopia Yirgacheffe',
     'Жасмин, бергамот, шабдалы', 'Jasmine, bergamot, peach',
     '1900–2200 м биіктікте өскен жуылған арабика. Сүзгіге арналған ашық қуыру гүл хош иісі мен шайға ұқсас жеңіл денесін ашады. Әр апта қуырамыз.',
     'Washed arabica grown at 1,900–2,200 m. A light filter roast brings out the floral aroma and tea-like body. Roasted every week.'),
    ('colombia-huila',
     'Колумбия Уила', 'Colombia Huila',
     'Карамель, қызыл алма, какао', 'Caramel, red apple, cocoa',
     'Күнде ішуге арналған теңгерімді кофе: тәтті, қышқылдығы жұмсақ. Эспрессоға да, воронкаға да жарасады.',
     'A balanced everyday coffee: sweet, with gentle acidity. Great as espresso and in a pour-over dripper.'),
    ('brazil-cerrado',
     'Бразилия Серрадо', 'Brazil Cerrado',
     'Жаңғақ, сүтті шоколад', 'Nuts, milk chocolate',
     'Табиғи өңдеу, орташа қуыру. Тығыз дене мен төмен қышқылдық — эспрессо мен капучиноға арналған классика.',
     'Natural process, medium roast. A full body and low acidity — a classic for espresso and cappuccino.'),
    ('kenya-aa',
     'Кения АА', 'Kenya AA',
     'Қара қарақат, грейпфрут', 'Blackcurrant, grapefruit',
     'Жидек қышқылдығы айқын, ашық әрі шырынды лот. Мінезі бар кофені ұнататындарға арналған.',
     'A bright, juicy lot with pronounced berry acidity. For those who like coffee with character.'),
    ('decaf-mexico',
     'Декаф Мексика', 'Decaf Mexico',
     'Қара шоколад, құрақ қант', 'Dark chocolate, cane sugar',
     'Кофеинсіз кофе: кофеин тау суымен алынған. Дәмінен ымыраға келмейтін кешкі кесе.',
     'Caffeine-free coffee, decaffeinated with mountain water. An evening cup with no compromise on taste.'),
    ('milk-oolong',
     'Сүтті улун', 'Milk Oolong',
     'Кілегейлі, гүлді · 100 г', 'Creamy, floral · 100 g',
     'Әлсіз ферменттелген тайвань улуны. 85–90 °C сумен демдеңіз, алты ретке дейін демдеуге шыдайды.',
     'A lightly oxidised Taiwanese oolong. Brew with water at 85–90 °C; it holds up to six infusions.'),
    ('assam-breakfast',
     'Таңғы Ассам', 'Assam Breakfast',
     'Уыт, бал · 100 г', 'Malt, honey · 100 g',
     'Үндістанның қою қара шайы. Сүтпен де, сүтсіз де дәмді, кофеден кем сергітпейді.',
     'A strong Indian black tea. Good with or without milk, and as invigorating as coffee.'),
    ('sencha',
     'Сенча', 'Sencha',
     'Балғын көк шөп, теңіз реңкі · 80 г', 'Fresh greens, a hint of the sea · 80 g',
     'Көктемде жиналған жапон жасыл шайы. 70 °C сумен бір минуттан аспай демдеңіз.',
     'Japanese green tea from the spring harvest. Brew at 70 °C for no longer than a minute.'),
    ('v60-dripper',
     'V60 воронкасы', 'V60 Dripper',
     'Керамика, 02 өлшемі', 'Ceramic, size 02',
     '1–4 кесеге арналған классикалық пуровер воронкасы. Керамика температураны ұстап тұрады және бөгде дәм бермейді.',
     'A classic pour-over dripper for 1–4 cups. Ceramic holds the temperature and adds no aftertaste.'),
    ('gooseneck-kettle',
     'Қаз мойынды шәйнек', 'Gooseneck Kettle',
     'Болат, 600 мл', 'Steel, 600 ml',
     'Жіңішке шүмегі суды біркелкі ағызып, құюды толық басқаруға мүмкіндік береді. Плитаның барлық түріне жарайды.',
     'The slim spout gives an even stream and full control over the pour. Works on every type of stove.'),
    ('hand-grinder',
     'Қол кофе ұнтақтағыш', 'Hand Grinder',
     'Болат тістер, 30 г', 'Steel burrs, 30 g',
     'Тот баспайтын болаттан жасалған конус тістер, ұнтақтаудың 24 деңгейі — түрік кофесінен француз пресіне дейін.',
     'Conical stainless steel burrs and 24 grind settings — from Turkish coffee to French press.'),
    ('paper-filters',
     'Қағаз сүзгілер', 'Paper Filters',
     '100 дана, 02 өлшемі', '100 pcs, size 02',
     'Воронкаға арналған, оттегімен ағартылған сүзгілер. Қағаз дәмін бермейді.',
     'Oxygen-bleached filters for the dripper. They leave no papery taste.'),
    ('ceramic-cup',
     'Керамика кесе', 'Ceramic Cup',
     'Қолдан жасалған, 250 мл', 'Handmade, 250 ml',
     'Күңгірт глазурьмен қапталған тас массадан жасалған кесе. Әрқайсысы бір-бірінен сәл өзгеше.',
     'A stoneware cup with a matte glaze. Each one is slightly different.'),
    ('double-wall-glass',
     'Қос қабырғалы стақан', 'Double-Wall Glass',
     'Боросиликат шыны, 300 мл', 'Borosilicate glass, 300 ml',
     'Жылуды сақтайды және саусақты күйдірмейді. Ыдыс жуғыш машинада жууға болады.',
     'Keeps drinks hot without burning your fingers. Dishwasher safe.')
  ) as v(slug, name_kk, name_en, subtitle_kk, subtitle_en, description_kk, description_en)
  where p.slug = v.slug;
  get diagnostics n = row_count;
  if n <> 14 then raise exception 'products: ожидалось 14 строк, обновлено %', n; end if;

  -- Русские тексты не изменились, заказ № 1003 на месте.
  if ru_before <> (select md5(string_agg(name || subtitle || description, '|' order by id)) from public.products)
     or cat_before <> (select md5(string_agg(name, '|' order by id)) from public.categories) then
    raise exception 'Русские тексты изменились — откат';
  end if;
  if not exists (select 1 from public.orders where number = 1003 and total = 3910 and currency = 'RUB') then
    raise exception 'Заказ № 1003 изменился — откат';
  end if;
end $$;

commit;
