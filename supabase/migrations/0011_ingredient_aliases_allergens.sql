-- 0011 食材别名 + 过敏原分类（第 2 批：#8 识别更准、#4 饮食标签自动识别、#5 以后的过敏替代也用它）
-- 可以重复运行

alter table public.ingredients add column if not exists aliases   text[] not null default '{}';
alter table public.ingredients add column if not exists allergens text[] not null default '{}';
-- allergens 可用的值：egg 蛋 / dairy 奶 / nuts 坚果 / peanut 花生 / gluten 麸质 / soy 大豆 / fish 鱼 / shellfish 虾蟹贝 / meat 肉 / honey 蜂蜜 / sesame 芝麻

-- 按名字给已有食材打过敏原（只在还没打过时打；植物奶、坚果酱这类先排除，免得误判成奶）
with base as (
  select id, lower(coalesce(name_key, '') || ' ' || coalesce(name->>'en', '') || ' ' || coalesce(name->>'zh', '') || ' ' || coalesce(name->>'ko', '')) as s
  from public.ingredients where allergens = '{}'
), tagged as (
  select id, array_remove(array[
    case when s ~ '(\megg|mayonnaise|蛋(?!白质)|달걀|계란|마요네즈)' then 'egg' end,
    case when s !~ '(almond|oat|soy|coconut|rice|cashew|peanut|plant)[ -]?(milk|butter|yog|cream)|杏仁奶|燕麦奶|豆奶|豆浆|椰奶|椰浆|花生酱|杏仁酱|아몬드|귀리|두유|코코넛|땅콩버터'
          and s ~ '(\mmilk\M|butter|cheese|yog|cream|kefir|ghee|parmesan|mozzarella|cheddar|whey|牛奶|黄油|奶酪|芝士|酸奶|奶油|酥油|우유|버터|치즈|요거트|크림|케피어)' then 'dairy' end,
    case when s ~ '(almond|hazelnut|walnut|cashew|pecan|pistachio|macadamia|pine nut|杏仁|榛子|核桃|腰果|碧根果|开心果|夏威夷果|松子|아몬드|호두|캐슈|피칸|피스타치오|잣)' then 'nuts' end,
    case when s ~ '(peanut|花生|땅콩)' then 'peanut' end,
    case when s ~ '(wheat|flour|bread|pasta|noodle|tortilla|barley|rye|couscous|soy sauce|面粉|面包|意面|面条|饼皮|大麦|酱油|밀가루|빵|파스타|국수|간장)' and s !~ '(rice noodle|glass noodle|konjac|米粉|粉丝|魔芋)' then 'gluten' end,
    case when s ~ '(\msoy|tofu|edamame|miso|tempeh|豆腐|大豆|毛豆|味噌|酱油|두부|된장|간장|콩)' then 'soy' end,
    case when s ~ '(fish|salmon|tuna|cod|mackerel|sardine|anchov|鱼|三文鱼|金枪鱼|鳕鱼|鲭鱼|沙丁鱼|凤尾鱼|생선|연어|참치|고등어|멸치)' then 'fish' end,
    case when s ~ '(shrimp|prawn|crab|clam|mussel|oyster|squid|octopus|虾|蟹|蛤|贝|蚝|鱿鱼|章鱼|새우|게|조개|홍합|굴|오징어|문어)' then 'shellfish' end,
    case when s ~ '(beef|pork|chicken|lamb|mutton|duck|turkey|bacon|ham\M|sausage|牛肉|猪肉|鸡肉|鸡胸|羊肉|鸭|培根|火腿|香肠|火鸡|소고기|돼지|닭|양고기|오리|베이컨|햄|소시지)' then 'meat' end,
    case when s ~ '(honey(?!dew)|蜂蜜|꿀)' then 'honey' end,
    case when s ~ '(sesame|tahini|芝麻|참깨|참기름)' then 'sesame' end
  ], null) as a
  from base
)
update public.ingredients i set allergens = t.a from tagged t where t.id = i.id and t.a <> '{}';

-- 常见的「植物奶」类，补进食材库，带别名（解决 unsweetened almond milk 只认出 milk 的问题）
insert into public.ingredients (name_key, name, aliases, allergens) values
  ('almond milk',  '{"en":"Almond Milk","zh":"杏仁奶","ko":"아몬드 우유"}', '{unsweetened almond milk,almond beverage,杏仁乳,无糖杏仁奶,아몬드 밀크,아몬드밀크}', '{nuts}'),
  ('oat milk',     '{"en":"Oat Milk","zh":"燕麦奶","ko":"귀리 우유"}',     '{oat beverage,无糖燕麦奶,오트밀크,오트 밀크}', '{gluten}'),
  ('soy milk',     '{"en":"Soy Milk","zh":"豆浆","ko":"두유"}',           '{soya milk,unsweetened soy milk,豆奶,无糖豆浆}', '{soy}'),
  ('coconut milk', '{"en":"Coconut Milk","zh":"椰奶","ko":"코코넛 밀크"}',   '{coconut cream,椰浆,코코넛밀크}', '{}')
on conflict (name_key) do update set aliases = excluded.aliases, allergens = case when public.ingredients.allergens = '{}' then excluded.allergens else public.ingredients.allergens end;

-- 检查：每类过敏原各有几个食材
select a as allergen, count(*) from public.ingredients, unnest(allergens) a group by a order by a;

-- 第 2 批 #2：缺语言的内容会先隐藏。下面先把几个产品标题补成三语，免得产品页突然变空
update public.items set title = title || '{"zh":"Naturehabit 100% 杏仁酱（顺滑），450g","ko":"네이처해빗 100% 아몬드 버터 스무스, 450g"}'::jsonb
  where type = 'product' and title->>'en' like 'Naturehabit 100% nut butter almond smooth%' and coalesce(title->>'zh', '') = '';
update public.items set title = title || '{"zh":"Gainuter 无糖 100% 花生酱（顺滑），500g","ko":"Gainuter 무가당 100% 땅콩버터 스무스, 500g"}'::jsonb
  where type = 'product' and title->>'en' like 'Gainuter unsweetened 100% peanut butter%' and coalesce(title->>'zh', '') = '';
update public.items set title = title || '{"zh":"Pretis 迷你椒盐卷饼","ko":"프레티스 미니 프레첼"}'::jsonb
  where type = 'product' and title->>'en' = 'Pretis mini pretzel' and coalesce(title->>'zh', '') = '';
update public.items set title = '{"en":"Gwangsik Farm Ripe Tomatoes, 1 kg","zh":"广植农场成熟番茄，1 公斤","ko":"광식이농장 완숙 토마토, 1kg"}'::jsonb
  where type = 'product' and title->>'ko' like '广植农场成熟番茄%';
update public.items set title = title || '{"ko":"풀무원 우유 토르티야 20cm (5장)"}'::jsonb
  where type = 'product' and title->>'en' like 'Pulmuone milk tortilla%' and coalesce(title->>'ko', '') = '';
update public.items set title = title || '{"ko":"곰곰 슈레드 모짜렐라 치즈 1kg"}'::jsonb
  where type = 'product' and title->>'en' like 'Gomgom shredded mozzarella%' and coalesce(title->>'ko', '') = '';
-- 顺手去掉标题前后多余的空格
update public.items set title = jsonb_build_object('en', trim(coalesce(title->>'en', '')), 'zh', trim(coalesce(title->>'zh', '')), 'ko', trim(coalesce(title->>'ko', '')))
  where title->>'zh' ~ '^\s|\s$' or title->>'ko' ~ '^\s|\s$' or title->>'en' ~ '^\s|\s$';
