-- 海藻类补充：裙带菜（미역，做海带汤 / 미역국 用的那种）和 海苔（김）
-- 以前只有「海带 / 다시마 / kelp」，菜谱里的 seaweed、건미역、김가루 都认不出来。
-- ① 新建两个食材 + 食材库页面（照片、简介、怎么用 / 挑 / 存），放在「海带」同一类下
-- ② 妈妈味道海带汤（미역국）里用的其实是裙带菜：把用料和步骤里的「海带」改成「裙带菜」，链接才会对
-- 可以重复运行。
begin;

-- 裙带菜 / 미역 / Wakame
insert into ingredients (name_key, name, aliases, allergens, review) values ('wakame',
  jsonb_build_object('zh','裙带菜','en','Wakame','ko','미역'),
  array['seaweed','dried seaweed','dried wakame','miyeok','wakame seaweed','干裙带菜','海带芽','건미역','자른 미역']::text[], '{}'::text[], false)
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x), review = false;

insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select k.parent_id, 'food', 'food-veg-black-purple-wakame', jsonb_build_object('zh','裙带菜','en','Wakame','ko','미역'), k.icon,
  'https://images.pexels.com/photos/13555356/pexels-photo-13555356.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', k.position + 1,
  (select coalesce(merged_into, id) from ingredients where name_key = 'wakame'),
  jsonb_build_object(
    'zh','韩国人生日必喝的미역국就是用它煮的。口感滑嫩，富含碘、钙和膳食纤维，几乎没有热量。',
    'en','The seaweed in miyeok-guk, the soup every Korean eats on their birthday. Silky and tender, rich in iodine, calcium and fibre, with almost no calories.',
    'ko','생일날 먹는 미역국의 주인공이에요. 부드럽고 요오드·칼슘·식이섬유가 풍부하며 열량은 거의 없어요.'),
  jsonb_build_object(
    'use', jsonb_build_object(
      'zh', E'**煮汤：**泡开后和牛肉、香油一起炒香再加水煮，就是韩式海带汤（미역국）。\n**凉拌：**泡开焯 10 秒，过冷水，加醋、蒜和芝麻拌匀。\n**味噌汤：**最后放一小撮干裙带菜，煮 1 分钟就好。',
      'en', E'**Soup:** Soak, stir-fry with beef and sesame oil, then simmer in water for miyeok-guk.\n**Salad:** Soak, blanch for 10 seconds, rinse cold, then toss with vinegar, garlic and sesame.\n**Miso Soup:** Add a small pinch of dried wakame at the end and simmer for 1 minute.',
      'ko', E'**국:** 불린 미역을 소고기·참기름과 볶은 뒤 물을 부어 끓이면 미역국이에요.\n**무침:** 불려서 10초 데치고 찬물에 헹군 뒤 식초·마늘·깨로 무쳐요.\n**된장국:** 마지막에 마른 미역을 조금 넣고 1분만 끓여요.'),
    'choose', jsonb_build_object(
      'zh', E'**颜色：**干的呈深绿到墨绿色，有光泽；发黄发白的不要。\n**配料：**只有裙带菜（可以带盐），不选加了调味料的。',
      'en', E'**Colour:** Dried wakame should be deep to dark green with a sheen; skip yellowish or pale pieces.\n**Label:** Wakame only (salt is fine); avoid seasoned versions.',
      'ko', E'**색:** 마른 미역은 진한 녹색에 윤기가 있어야 해요. 누렇거나 하얗게 바랜 건 피하세요.\n**원재료:** 미역만(소금은 괜찮아요) 들어간 것을 고르고 양념된 건 피하세요.'),
    'store', jsonb_build_object(
      'zh', E'**干的：**密封避光常温保存，可放 1 年。\n**泡开的：**当天用完；用不完沥干冷藏，2 天内吃完。\n**分量：**干的泡开后会涨到 8–10 倍，20 g 就够 4 人份汤。',
      'en', E'**Dried:** Seal and keep in a cool, dark place for up to a year.\n**Soaked:** Use the same day, or drain and refrigerate for up to 2 days.\n**Portion:** It swells 8–10 times when soaked — 20 g is enough soup for 4.',
      'ko', E'**마른 미역:** 밀봉해서 서늘하고 어두운 곳에 두면 1년까지 가요.\n**불린 미역:** 그날 쓰고, 남으면 물기를 빼서 냉장 2일 안에 드세요.\n**양:** 불리면 8~10배로 늘어나요. 20g이면 4인분 국으로 충분해요.'))
from ranking_nodes k where k.slug = 'food-veg-black-purple-kelp'
on conflict (slug) do nothing;

-- 海苔 / 김 / Laver (Nori)
-- 韩文名写「마른 김」（食材表和食材页都是）：单独一个「김」会把「김치」里的「김」也认成海苔
insert into ingredients (name_key, name, aliases, allergens, review) values ('laver',
  jsonb_build_object('zh','海苔','en','Laver (Nori)','ko','마른 김'),
  array['nori','laver','seaweed flakes','crispy seaweed flakes','roasted seaweed','seaweed sheets','紫菜','海苔碎','海苔片','김가루','구운 김','조미김','김밥김']::text[], '{}'::text[], false)
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x), review = false;

insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select k.parent_id, 'food', 'food-veg-black-purple-laver', jsonb_build_object('zh','海苔','en','Laver (Nori)','ko','마른 김'), k.icon,
  'https://images.pexels.com/photos/30874708/pexels-photo-30874708.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', k.position + 2,
  (select coalesce(merged_into, id) from ingredients where name_key = 'laver'),
  jsonb_build_object(
    'zh','烤得香脆的紫菜片，包饭团、做紫菜包饭、撒在拌饭上都好吃，富含碘和蛋白质。',
    'en','Crisp roasted laver sheets for rice balls, gimbap and rice bowls; rich in iodine and protein.',
    'ko','바삭하게 구운 김으로 주먹밥, 김밥, 비빔밥에 두루 써요. 요오드와 단백질이 풍부해요.'),
  jsonb_build_object(
    'use', jsonb_build_object(
      'zh', E'**包饭：**整张包紫菜包饭（김밥）或饭团。\n**撒面：**剪碎或捏碎，撒在拌饭、汤面、炒饭上。\n**汤：**撕小块放进蛋花汤、味噌汤，出锅前放。',
      'en', E'**Wraps:** Use whole sheets for gimbap or rice balls.\n**Topping:** Snip or crumble over rice bowls, noodle soups and fried rice.\n**Soup:** Tear into egg-drop or miso soup just before serving.',
      'ko', E'**싸기:** 한 장 그대로 김밥이나 주먹밥을 싸요.\n**고명:** 잘게 잘라 비빔밥, 국수, 볶음밥 위에 뿌려요.\n**국:** 달걀국이나 된장국에 마지막에 찢어 넣어요.'),
    'choose', jsonb_build_object(
      'zh', E'**颜色：**黑绿发亮、厚薄均匀，没有红斑或破洞。\n**配料：**选原味的（只有紫菜），调味海苔大多加了糖和油。',
      'en', E'**Colour:** Glossy blackish green, even thickness, no red patches or holes.\n**Label:** Choose plain laver (laver only); seasoned snack laver usually has sugar and oil added.',
      'ko', E'**색:** 윤기 나는 검녹색에 두께가 고르고 붉은 얼룩이나 구멍이 없는 것.\n**원재료:** 김만 들어간 생김을 고르세요. 조미김은 대부분 설탕과 기름이 들어가요.'),
    'store', jsonb_build_object(
      'zh', E'**防潮：**开封后放进密封袋，加一包干燥剂。\n**冷冻：**整包冷冻可放几个月，取出回温再打开，不会受潮。\n**回脆：**软了用平底锅小火干烤几秒。',
      'en', E'**Keep Dry:** Once opened, seal in a bag with a desiccant pack.\n**Freezer:** Freeze whole packs for months; let them come to room temperature before opening.\n**Re-crisp:** Toast softened sheets in a dry pan over low heat for a few seconds.',
      'ko', E'**습기 차단:** 뜯은 김은 지퍼백에 제습제와 함께 넣어요.\n**냉동:** 통째로 냉동하면 몇 달 가요. 꺼내서 실온에 둔 뒤 열어야 눅눅해지지 않아요.\n**다시 바삭하게:** 눅눅해지면 마른 팬에 약불로 몇 초 구워요.'))
from ranking_nodes k where k.slug = 'food-veg-black-purple-kelp'
on conflict (slug) do nothing;

-- 미역국 用的是裙带菜：把这道菜用料和步骤里的「海带」改成「裙带菜」
update recipe_details set
  ingredients = replace(replace(ingredients::text, '干海带（裙带菜，1 把）', '干裙带菜（1 把）'), '海带', '裙带菜')::jsonb,
  steps       = replace(replace(steps::text, '干海带', '干裙带菜'), '海带', '裙带菜')::jsonb
where item_id = 'b92ec0fc-e62d-47fb-b6c5-6358380199e3' and (ingredients::text like '%海带%' or steps::text like '%海带%');

commit;

select slug, name ->> 'zh' as 食材页 from ranking_nodes where slug in ('food-veg-black-purple-wakame', 'food-veg-black-purple-laver');
