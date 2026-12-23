-- 0019 过敏替换（B 版：打开菜谱自动换成「我的版本」）
-- 1) user_prefs：每个人自己的过敏食物和「自动替换」开关。只有本人能看能改（过敏属于健康信息，不放进公开的 profiles）
-- 2) ingredient_swaps：替换对照表。所有人可读，管理员可改
-- 3) 预置一批常见替换

create table if not exists public.user_prefs (
  user_id    uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  allergies  text[]  not null default '{}',
  auto_swap  boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.user_prefs enable row level security;
drop policy if exists user_prefs_own on public.user_prefs;
create policy user_prefs_own on public.user_prefs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.user_prefs to authenticated;

-- to_name：替换后的名字（三语）。里面写成 {7} 的数字会按原食材的数量放大（例如 2 个鸡蛋 → 亚麻籽粉 14g + 水 90ml），
--          这时份量栏留空；没有 {数字} 时，份量 = 原份量 × ratio，单位不变
-- to_short：步骤文字里用的短名（例如「亚麻籽糊」）
-- to_allergens：替换品本身含的过敏原。和用户的过敏冲突时跳过，用下一条
-- each_g：原食材按「克」写时，每「个」约多少克（鸡蛋 50），用来换算 {数字}
create table if not exists public.ingredient_swaps (
  id              uuid primary key default gen_random_uuid(),
  from_ingredient uuid not null references public.ingredients (id) on delete cascade,
  to_name         jsonb not null,
  to_short        jsonb,
  to_allergens    text[] not null default '{}',
  ratio           numeric not null default 1,
  each_g          numeric,
  position        int not null default 0,
  created_at      timestamptz not null default now()
);
create unique index if not exists ingredient_swaps_uniq on public.ingredient_swaps (from_ingredient, (to_name->>'en'));
alter table public.ingredient_swaps enable row level security;
drop policy if exists ingredient_swaps_read on public.ingredient_swaps;
drop policy if exists ingredient_swaps_admin on public.ingredient_swaps;
create policy ingredient_swaps_read on public.ingredient_swaps for select using (true);
create policy ingredient_swaps_admin on public.ingredient_swaps for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.ingredient_swaps to anon, authenticated;
grant insert, update, delete on public.ingredient_swaps to authenticated;

-- 预置替换（按食材的 name_key 找；食材库里没有的会自动跳过）
insert into public.ingredient_swaps (from_ingredient, to_name, to_short, to_allergens, ratio, each_g, position)
select i.id, v.to_name::jsonb, v.to_short::jsonb, v.al::text[], v.ratio, v.each_g, v.pos
from (values
  -- 蛋
  ('eggs', '{"en":"Flaxseed meal {7}g + water {45}ml","zh":"亚麻籽粉 {7}g + 水 {45}ml","ko":"아마씨 가루 {7}g + 물 {45}ml"}', '{"en":"flax egg","zh":"亚麻籽糊","ko":"아마씨 반죽"}', '{}', 1, 50, 0),
  ('eggs', '{"en":"Mashed banana {60}g","zh":"香蕉泥 {60}g","ko":"으깬 바나나 {60}g"}', '{"en":"banana","zh":"香蕉泥","ko":"바나나"}', '{}', 1, 50, 1),
  -- 奶
  ('milk', '{"en":"Oat milk","zh":"燕麦奶","ko":"귀리 우유"}', '{"en":"oat milk","zh":"燕麦奶","ko":"귀리 우유"}', '{gluten}', 1, null, 0),
  ('milk', '{"en":"Coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{"en":"coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{}', 1, null, 1),
  ('butter', '{"en":"Coconut oil","zh":"椰子油","ko":"코코넛 오일"}', '{"en":"coconut oil","zh":"椰子油","ko":"코코넛 오일"}', '{}', 1, null, 0),
  ('ghee', '{"en":"Coconut oil","zh":"椰子油","ko":"코코넛 오일"}', '{"en":"coconut oil","zh":"椰子油","ko":"코코넛 오일"}', '{}', 1, null, 0),
  ('yogurt', '{"en":"Coconut yogurt","zh":"椰子酸奶","ko":"코코넛 요거트"}', '{"en":"coconut yogurt","zh":"椰子酸奶","ko":"코코넛 요거트"}', '{}', 1, null, 0),
  ('kefir', '{"en":"Coconut yogurt","zh":"椰子酸奶","ko":"코코넛 요거트"}', '{"en":"coconut yogurt","zh":"椰子酸奶","ko":"코코넛 요거트"}', '{}', 1, null, 0),
  ('sour cream', '{"en":"Coconut yogurt","zh":"椰子酸奶","ko":"코코넛 요거트"}', '{"en":"coconut yogurt","zh":"椰子酸奶","ko":"코코넛 요거트"}', '{}', 1, null, 0),
  ('cooking cream', '{"en":"Coconut cream","zh":"椰浆","ko":"코코넛 크림"}', '{"en":"coconut cream","zh":"椰浆","ko":"코코넛 크림"}', '{}', 1, null, 0),
  ('cream cheese', '{"en":"Dairy-free cream cheese","zh":"植物奶油奶酪","ko":"식물성 크림치즈"}', '{"en":"dairy-free cream cheese","zh":"植物奶油奶酪","ko":"식물성 크림치즈"}', '{}', 1, null, 0),
  ('mozzarella', '{"en":"Dairy-free mozzarella","zh":"植物马苏里拉","ko":"식물성 모짜렐라"}', '{"en":"dairy-free cheese","zh":"植物奶酪","ko":"식물성 치즈"}', '{}', 1, null, 0),
  ('cheddar cheese', '{"en":"Dairy-free cheddar","zh":"植物切达","ko":"식물성 체다"}', '{"en":"dairy-free cheese","zh":"植物奶酪","ko":"식물성 치즈"}', '{}', 1, null, 0),
  ('parmesan cheese', '{"en":"Nutritional yeast","zh":"营养酵母","ko":"뉴트리셔널 이스트"}', '{"en":"nutritional yeast","zh":"营养酵母","ko":"뉴트리셔널 이스트"}', '{}', 0.5, null, 0),
  -- 坚果 / 花生
  ('almond milk', '{"en":"Oat milk","zh":"燕麦奶","ko":"귀리 우유"}', '{"en":"oat milk","zh":"燕麦奶","ko":"귀리 우유"}', '{gluten}', 1, null, 0),
  ('almond milk', '{"en":"Coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{"en":"coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{}', 1, null, 1),
  ('almond flour', '{"en":"Sunflower seed flour","zh":"葵花籽粉","ko":"해바라기씨 가루"}', '{"en":"sunflower seed flour","zh":"葵花籽粉","ko":"해바라기씨 가루"}', '{}', 1, null, 0),
  ('almond butter', '{"en":"Sunflower seed butter","zh":"葵花籽酱","ko":"해바라기씨 버터"}', '{"en":"sunflower seed butter","zh":"葵花籽酱","ko":"해바라기씨 버터"}', '{}', 1, null, 0),
  ('peanut butter', '{"en":"Sunflower seed butter","zh":"葵花籽酱","ko":"해바라기씨 버터"}', '{"en":"sunflower seed butter","zh":"葵花籽酱","ko":"해바라기씨 버터"}', '{}', 1, null, 0),
  ('almonds', '{"en":"Pumpkin seeds","zh":"南瓜子","ko":"호박씨"}', '{"en":"pumpkin seeds","zh":"南瓜子","ko":"호박씨"}', '{}', 1, null, 0),
  ('walnuts', '{"en":"Pumpkin seeds","zh":"南瓜子","ko":"호박씨"}', '{"en":"pumpkin seeds","zh":"南瓜子","ko":"호박씨"}', '{}', 1, null, 0),
  ('mixed nuts', '{"en":"Pumpkin & sunflower seeds","zh":"南瓜子 + 葵花籽","ko":"호박씨 + 해바라기씨"}', '{"en":"seeds","zh":"南瓜子和葵花籽","ko":"씨앗"}', '{}', 1, null, 0),
  ('macadamia nuts', '{"en":"Pumpkin seeds","zh":"南瓜子","ko":"호박씨"}', '{"en":"pumpkin seeds","zh":"南瓜子","ko":"호박씨"}', '{}', 1, null, 0),
  ('walnut oil', '{"en":"Extra virgin olive oil","zh":"特级初榨橄榄油","ko":"엑스트라 버진 올리브유"}', '{"en":"olive oil","zh":"橄榄油","ko":"올리브유"}', '{}', 1, null, 0),
  -- 麸质 / 大豆
  ('brewed soy sauce', '{"en":"Coconut aminos","zh":"椰子氨基酱油","ko":"코코넛 아미노스"}', '{"en":"coconut aminos","zh":"椰子氨基酱油","ko":"코코넛 아미노스"}', '{}', 1, null, 0),
  ('noodles', '{"en":"Rice noodles","zh":"米粉","ko":"쌀국수 면"}', '{"en":"rice noodles","zh":"米粉","ko":"쌀국수 면"}', '{}', 1, null, 0),
  ('pasta', '{"en":"Gluten-free pasta","zh":"无麸质意面","ko":"글루텐프리 파스타"}', '{"en":"gluten-free pasta","zh":"无麸质意面","ko":"글루텐프리 파스타"}', '{}', 1, null, 0),
  ('tortillas', '{"en":"Corn tortillas","zh":"玉米饼","ko":"옥수수 토르티야"}', '{"en":"corn tortillas","zh":"玉米饼","ko":"옥수수 토르티야"}', '{}', 1, null, 0),
  ('whole-wheat bread', '{"en":"Gluten-free bread","zh":"无麸质面包","ko":"글루텐프리 빵"}', '{"en":"gluten-free bread","zh":"无麸质面包","ko":"글루텐프리 빵"}', '{}', 1, null, 0),
  ('cooking wine', '{"en":"Sake","zh":"清酒","ko":"청주"}', '{"en":"sake","zh":"清酒","ko":"청주"}', '{}', 1, null, 0),
  ('oat milk', '{"en":"Coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{"en":"coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{}', 1, null, 0),
  ('soy milk', '{"en":"Oat milk","zh":"燕麦奶","ko":"귀리 우유"}', '{"en":"oat milk","zh":"燕麦奶","ko":"귀리 우유"}', '{gluten}', 1, null, 0),
  ('soy milk', '{"en":"Coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{"en":"coconut milk","zh":"椰奶","ko":"코코넛 밀크"}', '{}', 1, null, 1),
  ('edamame', '{"en":"Green peas","zh":"青豆","ko":"완두콩"}', '{"en":"green peas","zh":"青豆","ko":"완두콩"}', '{}', 1, null, 0),
  ('miso', '{"en":"Chickpea miso","zh":"鹰嘴豆味噌","ko":"병아리콩 된장"}', '{"en":"chickpea miso","zh":"鹰嘴豆味噌","ko":"병아리콩 된장"}', '{}', 1, null, 0),
  -- 鱼 / 虾蟹贝
  ('salmon', '{"en":"Chicken breast","zh":"鸡胸肉","ko":"닭가슴살"}', '{"en":"chicken","zh":"鸡胸肉","ko":"닭가슴살"}', '{meat}', 1, null, 0),
  ('cod', '{"en":"Chicken breast","zh":"鸡胸肉","ko":"닭가슴살"}', '{"en":"chicken","zh":"鸡胸肉","ko":"닭가슴살"}', '{meat}', 1, null, 0),
  ('mackerel', '{"en":"Chicken thigh","zh":"鸡腿肉","ko":"닭다리살"}', '{"en":"chicken","zh":"鸡腿肉","ko":"닭다리살"}', '{meat}', 1, null, 0),
  ('tuna', '{"en":"Chickpeas","zh":"鹰嘴豆","ko":"병아리콩"}', '{"en":"chickpeas","zh":"鹰嘴豆","ko":"병아리콩"}', '{}', 1, null, 0),
  ('sardines', '{"en":"Chickpeas","zh":"鹰嘴豆","ko":"병아리콩"}', '{"en":"chickpeas","zh":"鹰嘴豆","ko":"병아리콩"}', '{}', 1, null, 0),
  ('kimchi', '{"en":"Vegan kimchi","zh":"素泡菜","ko":"비건 김치"}', '{"en":"vegan kimchi","zh":"素泡菜","ko":"비건 김치"}', '{}', 1, null, 0),
  ('shrimp', '{"en":"King oyster mushroom","zh":"杏鲍菇","ko":"새송이버섯"}', '{"en":"king oyster mushroom","zh":"杏鲍菇","ko":"새송이버섯"}', '{}', 1, null, 0),
  -- 芝麻
  ('sesame oil', '{"en":"Perilla oil","zh":"紫苏籽油","ko":"들기름"}', '{"en":"perilla oil","zh":"紫苏籽油","ko":"들기름"}', '{}', 1, null, 0),
  -- 肉
  ('beef', '{"en":"King oyster mushroom","zh":"杏鲍菇","ko":"새송이버섯"}', '{"en":"mushroom","zh":"杏鲍菇","ko":"새송이버섯"}', '{}', 1, null, 0),
  ('pork', '{"en":"Shiitake mushroom","zh":"香菇","ko":"표고버섯"}', '{"en":"shiitake","zh":"香菇","ko":"표고버섯"}', '{}', 1, null, 0),
  ('chicken', '{"en":"Firm tofu","zh":"老豆腐","ko":"단단한 두부"}', '{"en":"tofu","zh":"豆腐","ko":"두부"}', '{soy}', 1, null, 0),
  ('chicken', '{"en":"Chickpeas","zh":"鹰嘴豆","ko":"병아리콩"}', '{"en":"chickpeas","zh":"鹰嘴豆","ko":"병아리콩"}', '{}', 1, null, 1),
  ('turkey breast', '{"en":"Firm tofu","zh":"老豆腐","ko":"단단한 두부"}', '{"en":"tofu","zh":"豆腐","ko":"두부"}', '{soy}', 1, null, 0),
  ('bacon', '{"en":"Smoked shiitake","zh":"烟熏香菇","ko":"훈제 표고버섯"}', '{"en":"smoked shiitake","zh":"烟熏香菇","ko":"훈제 표고버섯"}', '{}', 1, null, 0),
  ('bone broth', '{"en":"Vegetable broth","zh":"蔬菜高汤","ko":"채소 육수"}', '{"en":"vegetable broth","zh":"蔬菜高汤","ko":"채소 육수"}', '{}', 1, null, 0),
  -- 蜂蜜
  ('honey', '{"en":"Allulose syrup","zh":"阿洛酮糖浆","ko":"알룰로스 시럽"}', '{"en":"allulose syrup","zh":"阿洛酮糖浆","ko":"알룰로스 시럽"}', '{}', 1, null, 0)
) as v(key, to_name, to_short, al, ratio, each_g, pos)
join public.ingredients i on lower(i.name_key) = v.key and i.merged_into is null
on conflict do nothing;

-- 检查：返回预置了多少条替换
select count(*) as swaps from public.ingredient_swaps;
