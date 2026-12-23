-- 食材库补充：小葱、卷心菜、空心菜、面条、墨西哥薄饼、杏仁粉、八角、韩式辣酱、番茄膏、椰奶、杏仁奶、燕麦奶、豆浆、酸奶油
-- ① 食材表：没有就新建、有就补齐三语名 / 别名 / 过敏原  ② 加进食材库（带照片、简介、怎么用 / 挑 / 存）  ③ 把重复的乱食材并进正式食材
-- 只补空的，不覆盖已有内容；可以重复运行。
begin;

-- 小葱
insert into ingredients (name_key, name, aliases, allergens) values ('scallion', jsonb_build_object('zh','小葱','en','Scallion','ko','쪽파'), array['spring onion','spring onions','green onions','香葱','葱花','细葱']::text[], '{}'::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-veg-green-scallion', jsonb_build_object('zh','小葱','en','Scallion','ko','쪽파'), 'greenOnion', 'https://images.pexels.com/photos/7456538/pexels-photo-7456538.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'scallion'),
  jsonb_build_object('zh','细小清香的葱，葱白爆香、葱绿点缀，几乎每道中餐和韩餐都用得上。','en','Slim, fragrant onions — whites for flavouring the oil, greens for garnish; used in almost every Chinese and Korean dish.','ko','가늘고 향긋한 파예요. 흰 부분은 향을 내고 초록 부분은 고명으로, 한식·중식 어디에나 써요.'), jsonb_build_object('use', jsonb_build_object('zh','**爆香：**葱白切段和蒜一起下锅，先炒出香味再放主料。
**点缀：**葱绿切成葱花，出锅前撒上，颜色和香气都最好。
**韩式：**葱饼（파전）、凉拌葱丝（파채）都离不开它。','en','**Flavouring Oil:** Fry the white parts with garlic first, then add the main ingredients.
**Garnish:** Slice the greens and scatter just before serving for the best colour and aroma.
**Korean Dishes:** Essential for pajeon (scallion pancakes) and pajeori salad.','ko','**향 내기:** 흰 부분을 마늘과 먼저 볶아 향을 낸 뒤 주재료를 넣어요.
**고명:** 초록 부분을 송송 썰어 완성 직전에 뿌리면 색과 향이 가장 좋아요.
**한식:** 파전, 파채무침에 빠질 수 없어요.'), 'choose', jsonb_build_object('zh','**叶子：**翠绿挺直、没有发黄发蔫。
**根部：**白色部分饱满干净，根须新鲜。','en','**Leaves:** Bright green and upright, not yellow or wilted.
**Roots:** Plump, clean whites with fresh roots.','ko','**잎:** 선명한 초록색에 꼿꼿하고 누렇거나 시들지 않은 것.
**뿌리:** 흰 부분이 통통하고 깨끗하며 뿌리가 싱싱한 것.'), 'store', jsonb_build_object('zh','**冷藏：**用厨房纸包好装袋冷藏，可放 1 周。
**冷冻：**切成葱花装盒冷冻，炒菜煮汤直接用。','en','**Fridge:** Wrap in paper towel, bag and refrigerate for up to a week.
**Freezer:** Freeze chopped scallions in a box and use straight from frozen.','ko','**냉장:** 키친타월로 감싸 봉지에 넣어 냉장하면 1주일 정도 가요.
**냉동:** 송송 썰어 통에 담아 얼리면 바로 꺼내 쓸 수 있어요.'))
from ranking_nodes p where p.slug = 'food-veg-green'
on conflict (slug) do nothing;

-- 卷心菜
insert into ingredients (name_key, name, aliases, allergens) values ('cabbage', jsonb_build_object('zh','卷心菜','en','Cabbage','ko','양배추'), array['green cabbage','圆白菜','包菜','洋白菜','高丽菜']::text[], '{}'::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-veg-green-cabbage', jsonb_build_object('zh','卷心菜','en','Cabbage','ko','양배추'), 'cabbage', 'https://images.pexels.com/photos/6316537/pexels-photo-6316537.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'cabbage'),
  jsonb_build_object('zh','清甜爽脆、便宜耐放，富含维生素 C、K 和膳食纤维。','en','Sweet, crunchy, cheap and long-keeping, with plenty of vitamins C and K and fibre.','ko','달고 아삭하며 저렴하고 오래가요. 비타민 C·K와 식이섬유가 풍부해요.'), jsonb_build_object('use', jsonb_build_object('zh','**炒面 / 快炒：**切丝大火快炒，保持爽脆。
**凉拌 / 沙拉：**切细丝生吃，配醋和芝麻油。
**蒸 / 煮：**大叶片蒸软可以包饭（양배추쌈），也适合煮汤。','en','**Stir-Fries / Noodles:** Shred and stir-fry fast over high heat to keep it crisp.
**Slaw / Salad:** Shred finely and eat raw with vinegar and sesame oil.
**Steamed / Simmered:** Steam whole leaves for wraps (yangbaechu-ssam), or add to soups.','ko','**볶음 / 볶음면:** 채 썰어 센 불에 빠르게 볶으면 아삭해요.
**샐러드:** 곱게 채 썰어 식초와 참기름에 버무려요.
**찜 / 국:** 잎을 쪄서 양배추쌈으로 먹거나 국에 넣어요.'), 'choose', jsonb_build_object('zh','**手感：**拿起来沉甸甸、叶子包得紧实。
**切口：**根部切口新鲜、没有发黑。','en','**Feel:** Heavy for its size with tightly packed leaves.
**Stem:** Freshly cut base with no dark spots.','ko','**무게:** 묵직하고 잎이 단단하게 감긴 것.
**밑동:** 자른 면이 싱싱하고 거뭇하지 않은 것.'), 'store', jsonb_build_object('zh','**冷藏：**整颗用保鲜膜包好冷藏，可放 2–3 周。
**切开后：**切口贴保鲜膜，3–4 天内吃完。','en','**Fridge:** Wrap the whole head and refrigerate for 2–3 weeks.
**Once Cut:** Cover the cut side with film and use within 3–4 days.','ko','**냉장:** 통째로 랩에 싸서 냉장하면 2–3주 가요.
**자른 후:** 단면에 랩을 붙여 3–4일 안에 드세요.'))
from ranking_nodes p where p.slug = 'food-veg-green'
on conflict (slug) do nothing;

-- 空心菜
insert into ingredients (name_key, name, aliases, allergens) values ('water spinach', jsonb_build_object('zh','空心菜','en','Water Spinach','ko','공심채'), array['morning glory','通菜','蕹菜','ong choy']::text[], '{}'::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-veg-green-water-spinach', jsonb_build_object('zh','空心菜','en','Water Spinach','ko','공심채'), 'spinach', 'https://images.pexels.com/photos/13768938/pexels-photo-13768938.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'water spinach'),
  jsonb_build_object('zh','茎脆叶嫩、热量极低，大火蒜蓉快炒是最经典的吃法。','en','Crisp stems and tender leaves, very low in calories — best stir-fried fast with garlic.','ko','줄기는 아삭하고 잎은 연하며 칼로리가 아주 낮아요. 마늘과 센 불에 볶는 게 가장 맛있어요.'), jsonb_build_object('use', jsonb_build_object('zh','**蒜蓉快炒：**大火热油，蒜末爆香后下菜，1–2 分钟出锅。
**先茎后叶：**茎比叶难熟，切段后先下茎。','en','**Garlic Stir-Fry:** Fry garlic in hot oil, add the greens and cook 1–2 minutes.
**Stems First:** Stems take longer, so add them before the leaves.','ko','**마늘볶음:** 뜨거운 기름에 마늘을 볶고 공심채를 넣어 1–2분이면 완성.
**줄기 먼저:** 줄기가 늦게 익으니 먼저 넣어요.'), 'choose', jsonb_build_object('zh','**茎：**掐一下能轻松折断、断口出水，说明嫩。
**叶子：**翠绿没有黄叶和烂叶。','en','**Stems:** Snap easily and look juicy — a sign of tenderness.
**Leaves:** Bright green with no yellow or slimy leaves.','ko','**줄기:** 쉽게 똑 부러지고 물기가 있으면 연해요.
**잎:** 누렇거나 무른 잎이 없는 것.'), 'store', jsonb_build_object('zh','**冷藏：**用湿纸巾包根部装袋冷藏，2–3 天内吃完，放久会发黑。','en','**Fridge:** Wrap the ends in damp paper, bag and use within 2–3 days before it darkens.','ko','**냉장:** 밑동을 젖은 키친타월로 감싸 2–3일 안에 드세요. 오래 두면 검게 변해요.'))
from ranking_nodes p where p.slug = 'food-veg-green'
on conflict (slug) do nothing;

-- 面条
insert into ingredients (name_key, name, aliases, allergens) values ('noodles', jsonb_build_object('zh','面条','en','Noodles','ko','국수'), array['fresh noodles','wheat noodles','whole wheat noodles','fresh whole wheat noodles','鲜面条','全麦面条','全麦鲜面条','挂面','乌冬面','udon','생면','칼국수 면','우동면']::text[], array['gluten']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-grain-noodles', jsonb_build_object('zh','面条','en','Noodles','ko','국수'), 'pasta', 'https://images.pexels.com/photos/13441988/pexels-photo-13441988.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'noodles'),
  jsonb_build_object('zh','家常主食，优先选全麦或配料简单（只有面粉、水、盐）的面条。','en','An everyday staple — choose wholewheat or simple noodles made only from flour, water and salt.','ko','집밥의 주식이에요. 통밀이나 밀가루·물·소금만 들어간 단순한 면을 고르세요.'), jsonb_build_object('use', jsonb_build_object('zh','**炒面：**面条煮到八分熟过冷水，沥干再下锅炒，不粘不坨。
**汤面：**面条单独煮好再放进汤里，汤不会变浑。
**凉面：**煮好用冰水冲凉，口感更有弹性。','en','**Stir-Fried Noodles:** Cook until just shy of done, rinse in cold water and drain before frying so they stay separate.
**Noodle Soup:** Cook noodles separately, then add to the broth so it stays clear.
**Cold Noodles:** Chill in ice water after cooking for a springier bite.','ko','**볶음면:** 80% 정도 삶아 찬물에 헹궈 물기를 뺀 뒤 볶으면 붙지 않아요.
**국수:** 면을 따로 삶아 국물에 넣으면 국물이 탁해지지 않아요.
**냉면 / 비빔면:** 삶은 뒤 얼음물에 헹구면 더 쫄깃해요.'), 'choose', jsonb_build_object('zh','**配料表：**越短越好，避开添加糖、改良剂和色素。
**全麦：**配料第一位是全麦粉的才是真全麦面。','en','**Label:** The shorter the better — avoid added sugar, improvers and colouring.
**Wholewheat:** Real wholewheat noodles list wholewheat flour first.','ko','**원재료:** 짧을수록 좋아요. 당·개량제·색소가 든 건 피하세요.
**통밀:** 원재료 첫 줄이 통밀가루여야 진짜 통밀면이에요.'), 'store', jsonb_build_object('zh','**干面：**密封放阴凉处，按包装保质期。
**鲜面：**冷藏 2–3 天，或分份冷冻 1 个月，冻着直接下锅。','en','**Dried:** Keep sealed in a cool, dry place; follow the best-before date.
**Fresh:** Fridge 2–3 days, or freeze in portions for a month and cook from frozen.','ko','**건면:** 밀봉해 서늘한 곳에 두고 유통기한을 지켜요.
**생면:** 냉장 2–3일, 소분해 냉동하면 1개월. 얼린 채로 바로 삶아요.'))
from ranking_nodes p where p.slug = 'food-grain'
on conflict (slug) do nothing;

-- 墨西哥薄饼
insert into ingredients (name_key, name, aliases, allergens) values ('tortillas', jsonb_build_object('zh','墨西哥薄饼','en','Tortillas','ko','토르티야'), array['tortilla','flour tortillas','corn tortillas','large flour tortillas','small corn tortillas','卷饼','玉米饼']::text[], array['gluten']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-grain-tortillas', jsonb_build_object('zh','墨西哥薄饼','en','Tortillas','ko','토르티야'), 'bread', 'https://images.pexels.com/photos/33539389/pexels-photo-33539389.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'tortillas'),
  jsonb_build_object('zh','做卷饼、快手披萨和墨西哥芝士饼（quesadilla）的万能饼皮。','en','The all-purpose wrap for burritos, quick pizzas and quesadillas.','ko','부리토, 간단 피자, 퀘사디아에 두루 쓰는 만능 반죽이에요.'), jsonb_build_object('use', jsonb_build_object('zh','**卷饼：**微微加热变软后包入蛋、肉和蔬菜。
**快手披萨：**抹番茄酱、撒奶酪，平底锅或烤箱 5 分钟。
**Quesadilla：**两张夹奶酪，平底锅两面煎到金黄。','en','**Wraps:** Warm briefly so it softens, then fill with eggs, meat and vegetables.
**Quick Pizza:** Spread tomato sauce, add cheese and bake or pan-cook for 5 minutes.
**Quesadilla:** Sandwich cheese between two and pan-fry until golden on both sides.','ko','**랩:** 살짝 데워 부드럽게 한 뒤 달걀, 고기, 채소를 싸요.
**간단 피자:** 토마토소스와 치즈를 올려 팬이나 오븐에 5분.
**퀘사디아:** 두 장 사이에 치즈를 넣고 팬에 앞뒤로 노릇하게 구워요.'), 'choose', jsonb_build_object('zh','**配料：**选配料简单、不加糖的；全麦或玉米饼更好。','en','**Ingredients:** Pick simple ones with no added sugar; wholewheat or corn is better.','ko','**원재료:** 설탕 없이 단순한 것, 통밀이나 옥수수 토르티야가 좋아요.'), 'store', jsonb_build_object('zh','**开封后：**密封冷藏 1 周，或每张隔油纸冷冻 1–2 个月。','en','**Once Opened:** Seal and refrigerate for a week, or freeze with paper between sheets for 1–2 months.','ko','**개봉 후:** 밀봉해 냉장 1주, 한 장씩 종이를 끼워 냉동하면 1–2개월.'))
from ranking_nodes p where p.slug = 'food-grain'
on conflict (slug) do nothing;

-- 杏仁粉
insert into ingredients (name_key, name, aliases, allergens) values ('almond flour', jsonb_build_object('zh','杏仁粉','en','Almond Flour','ko','아몬드 가루'), array['ground almonds','almond meal','扁桃仁粉','아몬드파우더']::text[], array['nuts']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-fat-almond-flour', jsonb_build_object('zh','杏仁粉','en','Almond Flour','ko','아몬드 가루'), 'almond', 'https://images.pexels.com/photos/6824312/pexels-photo-6824312.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'almond flour'),
  jsonb_build_object('zh','去皮杏仁磨成的粉，低碳水、无麸质，烘焙时能替代部分面粉。','en','Finely ground blanched almonds — low-carb and gluten-free, it can replace some flour in baking.','ko','껍질 벗긴 아몬드를 곱게 간 가루로 저탄수·글루텐프리예요. 베이킹에서 밀가루 일부를 대신해요.'), jsonb_build_object('use', jsonb_build_object('zh','**烘焙：**替代 1/4–1/2 的面粉，蛋糕更湿润、带坚果香。
**裹粉：**代替面包糠裹鸡胸、鱼排再煎烤。','en','**Baking:** Swap in for a quarter to half of the flour for moister, nuttier cakes.
**Coating:** Use instead of breadcrumbs for chicken or fish before pan-frying or baking.','ko','**베이킹:** 밀가루의 1/4–1/2을 바꾸면 더 촉촉하고 고소해요.
**튀김옷:** 빵가루 대신 닭가슴살이나 생선에 묻혀 구워요.'), 'choose', jsonb_build_object('zh','**颜色：**选去皮的细粉（blanched），颜色浅、口感细。
**配料：**只有杏仁一种成分。','en','**Colour:** Choose blanched, finely ground flour — pale and fine.
**Ingredients:** Almonds should be the only ingredient.','ko','**색:** 껍질 벗긴 고운 가루(블랜치드)가 색이 밝고 곱다.
**원재료:** 아몬드 한 가지만 들어간 것.'), 'store', jsonb_build_object('zh','**冷藏 / 冷冻：**油脂多容易变质，开封后密封冷藏 3 个月或冷冻 6 个月。','en','**Fridge / Freezer:** Its oils go rancid easily — seal and refrigerate for 3 months or freeze for 6.','ko','**냉장 / 냉동:** 기름이 많아 쉽게 산패하니 밀봉해 냉장 3개월, 냉동 6개월.'))
from ranking_nodes p where p.slug = 'food-fat'
on conflict (slug) do nothing;

-- 八角
insert into ingredients (name_key, name, aliases, allergens) values ('star anise', jsonb_build_object('zh','八角','en','Star Anise','ko','팔각'), array['大料','茴香','anise star']::text[], '{}'::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-season-spices-star-anise', jsonb_build_object('zh','八角','en','Star Anise','ko','팔각'), 'cinnamon', 'https://images.pexels.com/photos/1437452/pexels-photo-1437452.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'star anise'),
  jsonb_build_object('zh','温暖的甘草香，红烧、卤味和炖牛肉的灵魂香料。','en','A warm, liquorice-like spice — the soul of red-braised dishes, master stocks and beef stews.','ko','감초 같은 따뜻한 향으로 조림, 장조림, 소고기찜의 핵심 향신료예요.'), jsonb_build_object('use', jsonb_build_object('zh','**红烧 / 卤：**1–2 颗就够，和桂皮、香叶一起炖。
**炖牛肉：**去腥增香，炖完捞出不吃。','en','**Braising / Master Stock:** 1–2 pods are enough, simmered with cinnamon and bay leaf.
**Beef Stew:** Removes gamey smells and adds depth; take it out before serving.','ko','**조림 / 장조림:** 1–2개면 충분하고 계피, 월계수잎과 함께 끓여요.
**소고기찜:** 잡내를 잡고 향을 더해요. 다 익으면 건져 내요.'), 'choose', jsonb_build_object('zh','**外形：**八个角完整、颜色红棕、香气浓。','en','**Look:** Whole eight-pointed stars, reddish-brown, strongly fragrant.','ko','**모양:** 여덟 꼭지가 온전하고 적갈색에 향이 진한 것.'), 'store', jsonb_build_object('zh','**密封避光：**放密封罐常温保存，1 年内香气最好。','en','**Sealed and Dark:** Keep in an airtight jar at room temperature; best within a year.','ko','**밀폐·차광:** 밀폐 용기에 상온 보관, 1년 안에 쓰면 향이 좋아요.'))
from ranking_nodes p where p.slug = 'food-season-spices'
on conflict (slug) do nothing;

-- 韩式辣酱
insert into ingredients (name_key, name, aliases, allergens) values ('gochujang', jsonb_build_object('zh','韩式辣酱','en','Gochujang','ko','고추장'), array['korean chili paste','韩国辣椒酱','红辣椒酱']::text[], array['gluten','soy']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-season-basics-gochujang', jsonb_build_object('zh','韩式辣酱','en','Gochujang','ko','고추장'), 'chiliFlakes', 'https://images.pexels.com/photos/19702489/pexels-photo-19702489.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'gochujang'),
  jsonb_build_object('zh','发酵的韩式辣椒酱，甜辣咸鲜。市售大多加了糖，尽量选无糖或少糖款。','en','Fermented Korean chilli paste — sweet, spicy and savoury. Most brands add sugar, so look for no- or low-sugar ones.','ko','발효 고추장으로 달고 맵고 감칠맛이 나요. 대부분 당이 들어 있으니 무설탕·저당 제품을 고르세요.'), jsonb_build_object('use', jsonb_build_object('zh','**拌饭 / 炒年糕：**加酿造酱油、蒜和阿洛酮糖调成酱汁。
**腌肉：**和梨泥、蒜一起腌猪肉或鸡肉，再烤或炒。','en','**Bibimbap / Tteokbokki:** Mix with brewed soy sauce, garlic and allulose for the sauce.
**Marinades:** Combine with grated pear and garlic for pork or chicken, then grill or stir-fry.','ko','**비빔밥 / 떡볶이:** 양조간장, 마늘, 알룰로스와 섞어 양념장을 만들어요.
**양념구이:** 배즙, 마늘과 함께 돼지고기나 닭고기를 재워 굽거나 볶아요.'), 'choose', jsonb_build_object('zh','**配料表：**看糖（물엿、설탕）排在第几位，越靠后越好，或选「무설탕」。','en','**Label:** Check where sugar or corn syrup appears — the further down the better, or choose “sugar-free”.','ko','**원재료:** 물엿·설탕이 뒤쪽에 있을수록 좋고, 「무설탕」 제품도 있어요.'), 'store', jsonb_build_object('zh','**冷藏：**开封后冷藏，用干净勺子取，可放数月。','en','**Fridge:** Refrigerate once opened and use a clean spoon; it keeps for months.','ko','**냉장:** 개봉 후 냉장하고 깨끗한 숟가락으로 덜면 몇 달 가요.'))
from ranking_nodes p where p.slug = 'food-season-basics'
on conflict (slug) do nothing;

-- 番茄膏
insert into ingredients (name_key, name, aliases, allergens) values ('tomato paste', jsonb_build_object('zh','番茄膏','en','Tomato Paste','ko','토마토 페이스트'), array['tomato puree','浓缩番茄膏','番茄浓缩酱']::text[], '{}'::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-season-basics-tomato-paste', jsonb_build_object('zh','番茄膏','en','Tomato Paste','ko','토마토 페이스트'), 'tomato', 'https://images.pexels.com/photos/4361645/pexels-photo-4361645.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'tomato paste'),
  jsonb_build_object('zh','浓缩的番茄，颜色深红、鲜味足，一小勺就能让酱汁更浓郁。','en','Concentrated tomatoes, deep red and rich in umami — a spoonful makes any sauce richer.','ko','토마토를 진하게 졸인 것으로 한 숟가락이면 소스가 훨씬 진해져요.'), jsonb_build_object('use', jsonb_build_object('zh','**先炒一下：**下锅后用油炒 1 分钟，酸味变柔、香味更浓。
**意面酱 / 炖菜：**配番茄、洋葱炖成酱，不需要加糖。','en','**Fry It First:** Cook in oil for a minute to mellow the acidity and deepen the flavour.
**Pasta Sauce / Stews:** Simmer with tomatoes and onion — no sugar needed.','ko','**먼저 볶기:** 기름에 1분 볶으면 신맛이 줄고 풍미가 깊어져요.
**파스타 소스 / 스튜:** 토마토, 양파와 끓이면 설탕이 필요 없어요.'), 'choose', jsonb_build_object('zh','**配料：**只有番茄（可以有少量盐），不要番茄酱（ketchup）。','en','**Ingredients:** Tomatoes only (a little salt is fine) — not ketchup.','ko','**원재료:** 토마토만(소금 약간은 괜찮아요). 케첩과는 달라요.'), 'store', jsonb_build_object('zh','**开封后：**冷藏 1 周；或按一勺一份冷冻，随用随取。','en','**Once Opened:** Refrigerate for a week, or freeze in tablespoon portions.','ko','**개봉 후:** 냉장 1주, 또는 한 숟가락씩 얼려 두고 써요.'))
from ranking_nodes p where p.slug = 'food-season-basics'
on conflict (slug) do nothing;

-- 椰奶
insert into ingredients (name_key, name, aliases, allergens) values ('coconut milk', jsonb_build_object('zh','椰奶','en','Coconut Milk','ko','코코넛 밀크'), '{}'::text[], '{}'::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-dairy-coconut-milk', jsonb_build_object('zh','椰奶','en','Coconut Milk','ko','코코넛 밀크'), 'milk', 'https://images.pexels.com/photos/9814722/pexels-photo-9814722.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'coconut milk'),
  jsonb_build_object('zh','浓郁顺滑的植物奶，咖喱、东南亚汤和无奶甜品的好帮手。','en','Rich, silky plant milk — great for curries, Southeast Asian soups and dairy-free desserts.','ko','진하고 부드러운 식물성 밀크로 카레, 동남아 국물, 유제품 없는 디저트에 좋아요.'), jsonb_build_object('use', jsonb_build_object('zh','**咖喱 / 冬阴功：**最后加入小火煮开，汤底更顺滑。
**无奶甜品：**配奇亚籽、芒果做布丁，用阿洛酮糖调甜。','en','**Curry / Tom Yum:** Add at the end and simmer gently for a silky base.
**Dairy-Free Desserts:** Make chia or mango pudding, sweetened with allulose.','ko','**카레 / 똠얌:** 마지막에 넣고 약불로 끓이면 부드러워요.
**디저트:** 치아씨드, 망고와 푸딩을 만들고 알룰로스로 단맛을 내요.'), 'choose', jsonb_build_object('zh','**配料：**椰子 + 水最好，不要加糖的「椰浆饮料」。','en','**Ingredients:** Coconut and water is best — avoid sweetened coconut drinks.','ko','**원재료:** 코코넛과 물만 든 것, 가당 음료는 피하세요.'), 'store', jsonb_build_object('zh','**开封后：**倒进玻璃容器冷藏 3–4 天，或倒进冰格冷冻。','en','**Once Opened:** Refrigerate in a glass container for 3–4 days, or freeze in ice-cube trays.','ko','**개봉 후:** 유리 용기에 옮겨 냉장 3–4일, 또는 얼음틀에 얼려요.'))
from ranking_nodes p where p.slug = 'food-dairy'
on conflict (slug) do nothing;

-- 杏仁奶
insert into ingredients (name_key, name, aliases, allergens) values ('almond milk', jsonb_build_object('zh','杏仁奶','en','Almond Milk','ko','아몬드 우유'), '{}'::text[], array['nuts']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-dairy-almond-milk', jsonb_build_object('zh','杏仁奶','en','Almond Milk','ko','아몬드 우유'), 'milk', 'https://images.pexels.com/photos/17272972/pexels-photo-17272972.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'almond milk'),
  jsonb_build_object('zh','低热量的植物奶，口感清淡，选「无糖」款最适合日常。','en','A light, low-calorie plant milk — the unsweetened kind is best for everyday use.','ko','칼로리가 낮고 담백한 식물성 우유로 「무가당」이 일상용으로 가장 좋아요.'), jsonb_build_object('use', jsonb_build_object('zh','**燕麦 / 奶昔：**直接代替牛奶，热量更低。
**烘焙：**1:1 代替牛奶，蛋糕一样湿润。','en','**Oats / Smoothies:** Use in place of milk for fewer calories.
**Baking:** Swap 1:1 for milk; cakes stay just as moist.','ko','**오트밀 / 스무디:** 우유 대신 넣으면 칼로리가 낮아요.
**베이킹:** 우유와 1:1로 바꿔도 촉촉해요.'), 'choose', jsonb_build_object('zh','**看标签：**选「无糖 / Unsweetened / 무가당」，杏仁含量越高越香。','en','**Label:** Choose “unsweetened”; the higher the almond content, the richer the taste.','ko','**라벨:** 「무가당」을 고르고, 아몬드 함량이 높을수록 고소해요.'), 'store', jsonb_build_object('zh','**开封后：**冷藏 7–10 天，喝前摇匀。','en','**Once Opened:** Refrigerate for 7–10 days; shake before use.','ko','**개봉 후:** 냉장 7–10일, 마시기 전에 흔들어 주세요.'))
from ranking_nodes p where p.slug = 'food-dairy'
on conflict (slug) do nothing;

-- 燕麦奶
insert into ingredients (name_key, name, aliases, allergens) values ('oat milk', jsonb_build_object('zh','燕麦奶','en','Oat Milk','ko','귀리 우유'), '{}'::text[], array['gluten']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-dairy-oat-milk', jsonb_build_object('zh','燕麦奶','en','Oat Milk','ko','귀리 우유'), 'milk', 'https://images.pexels.com/photos/8681508/pexels-photo-8681508.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'oat milk'),
  jsonb_build_object('zh','带天然谷物甜味的植物奶，顺滑、适合咖啡和燕麦碗。','en','Plant milk with natural cereal sweetness — smooth, great in coffee and oat bowls.','ko','곡물의 자연스러운 단맛이 나는 식물성 우유로 커피, 오트밀에 잘 어울려요.'), jsonb_build_object('use', jsonb_build_object('zh','**咖啡：**咖啡师款（Barista）更容易打出奶泡。
**燕麦碗 / 酱汁：**代替牛奶做白酱、汤，口感一样顺滑。','en','**Coffee:** Barista versions froth best.
**Oat Bowls / Sauces:** Replace milk in white sauces and soups for the same creaminess.','ko','**커피:** 바리스타용이 거품이 잘 나요.
**오트밀 / 소스:** 화이트소스나 수프에 우유 대신 넣어도 부드러워요.'), 'choose', jsonb_build_object('zh','**看标签：**选无添加糖款；过敏麸质的人选认证无麸质的。','en','**Label:** Pick ones with no added sugar; choose certified gluten-free if you avoid gluten.','ko','**라벨:** 당 무첨가 제품, 글루텐을 피한다면 글루텐프리 인증 제품을 고르세요.'), 'store', jsonb_build_object('zh','**开封后：**冷藏 7–10 天，喝前摇匀。','en','**Once Opened:** Refrigerate for 7–10 days; shake well.','ko','**개봉 후:** 냉장 7–10일, 흔들어 마셔요.'))
from ranking_nodes p where p.slug = 'food-dairy'
on conflict (slug) do nothing;

-- 豆浆
insert into ingredients (name_key, name, aliases, allergens) values ('soy milk', jsonb_build_object('zh','豆浆','en','Soy Milk','ko','두유'), '{}'::text[], array['soy']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-dairy-soy-milk', jsonb_build_object('zh','豆浆','en','Soy Milk','ko','두유'), 'milk', 'https://images.pexels.com/photos/4518615/pexels-photo-4518615.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'soy milk'),
  jsonb_build_object('zh','植物蛋白最高的植物奶，蛋白质含量接近牛奶。','en','The most protein-rich plant milk, close to cow’s milk in protein.','ko','식물성 우유 중 단백질이 가장 많아 우유와 비슷해요.'), jsonb_build_object('use', jsonb_build_object('zh','**早餐：**直接喝，或配燕麦、全麦面包。
**豆浆锅 / 汤：**做韩式豆浆面（콩국수）或豆浆火锅。','en','**Breakfast:** Drink as is, or with oats and wholewheat bread.
**Hot Pot / Soups:** Use for kongguksu (cold soy-milk noodles) or soy-milk hot pot.','ko','**아침:** 그대로 마시거나 오트밀, 통밀빵과 함께.
**콩국수 / 전골:** 콩국수나 두유 전골에 써요.'), 'choose', jsonb_build_object('zh','**看标签：**选无糖（무가당）、大豆含量高的。','en','**Label:** Choose unsweetened with a high soybean content.','ko','**라벨:** 무가당에 대두 함량이 높은 것.'), 'store', jsonb_build_object('zh','**自制豆浆：**冷藏 1–2 天；盒装开封后冷藏 3–5 天。','en','**Homemade:** Refrigerate 1–2 days; opened cartons 3–5 days.','ko','**집에서 만든 것:** 냉장 1–2일, 시판 제품은 개봉 후 3–5일.'))
from ranking_nodes p where p.slug = 'food-dairy'
on conflict (slug) do nothing;

-- 酸奶油
insert into ingredients (name_key, name, aliases, allergens) values ('sour cream', jsonb_build_object('zh','酸奶油','en','Sour Cream','ko','사워크림'), '{}'::text[], array['dairy']::text[])
on conflict (name_key) do update set name = coalesce(ingredients.name, '{}') || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens, '{}') || excluded.allergens) x);
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-dairy-sour-cream', jsonb_build_object('zh','酸奶油','en','Sour Cream','ko','사워크림'), 'cheese', 'https://images.pexels.com/photos/7144518/pexels-photo-7144518.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop', 500,
  (select coalesce(merged_into, id) from ingredients where name_key = 'sour cream'),
  jsonb_build_object('zh','微酸浓稠的发酵奶油，配墨西哥菜、烤土豆很合适；也可以用希腊酸奶代替。','en','Thick, tangy cultured cream — great with Mexican dishes and baked potatoes; Greek yogurt works as a swap.','ko','진하고 새콤한 발효 크림으로 멕시코 요리, 구운 감자에 잘 어울려요. 그릭요거트로 대신해도 돼요.'), jsonb_build_object('use', jsonb_build_object('zh','**蘸酱：**加香葱、蒜末调成蘸酱，配蔬菜条。
**墨西哥菜：**放在卷饼、塔可、quesadilla 上。','en','**Dips:** Mix with scallions and garlic for a veggie dip.
**Mexican Dishes:** Top burritos, tacos and quesadillas.','ko','**딥소스:** 쪽파, 마늘을 섞어 채소 스틱과 곁들여요.
**멕시코 요리:** 부리토, 타코, 퀘사디아에 올려요.'), 'choose', jsonb_build_object('zh','**配料：**只有奶油和乳酸菌的最好，避开加淀粉、增稠剂的。','en','**Ingredients:** Just cream and cultures is best; skip ones with starch or thickeners.','ko','**원재료:** 크림과 유산균만 든 것, 전분·증점제가 든 건 피하세요.'), 'store', jsonb_build_object('zh','**开封后：**冷藏 1–2 周，表面出水搅匀即可，发霉就丢掉。','en','**Once Opened:** Refrigerate 1–2 weeks; stir in any liquid, but discard if mouldy.','ko','**개봉 후:** 냉장 1–2주, 물이 생기면 저어 쓰고 곰팡이가 피면 버려요.'))
from ranking_nodes p where p.slug = 'food-dairy'
on conflict (slug) do nothing;

-- ③ 合并重复食材（旧的指向正式的，菜谱里的下划线和链接会跳到正式那一页）
update ingredients o set merged_into = t.id
from (values
  ('spring onion', 'scallion'),
  ('spring onions', 'scallion'),
  ('15g scallions', 'scallion'),
  ('korean chili flakes', 'chili flakes'),
  ('gochugaru', 'chili flakes'),
  ('ground cumin', 'cumin'),
  ('ground cumin / 孜然粉', 'cumin'),
  ('ground cumin 孜然粉', 'cumin'),
  ('ground cumin 1 茶匙 孜然粉', 'cumin'),
  ('dried oregano', 'oregano'),
  ('fresh parsley', 'parsley'),
  ('ground black pepper', 'black pepper'),
  ('후추', 'black pepper'),
  ('spaghetti', 'pasta'),
  ('spaghetti / 義大利直麵', 'pasta'),
  ('aged kimchi', 'kimchi'),
  ('well-fermented napa cabbage kimchi', 'kimchi'),
  ('firm tofu', 'tofu'),
  ('firm or medium-firm tofu', 'tofu'),
  ('large eggs', 'eggs'),
  ('eggs / 鸡蛋', 'eggs'),
  ('5 eggs / 5个 鸡蛋', 'eggs'),
  ('鸡蛋 5个', 'eggs'),
  ('pork belly', 'pork'),
  ('pork front leg', 'pork'),
  ('pork belly or pork shoulder', 'pork'),
  ('돼지고기 등심', 'pork'),
  ('ground beef', 'beef'),
  ('ground beef / 牛絞肉', 'beef'),
  ('ground beef / 牛肉糜', 'beef'),
  ('ground beef 牛肉糜', 'beef'),
  ('shredded mozzarella cheese', 'mozzarella'),
  ('100g shredded mozzarella cheese', 'mozzarella'),
  ('50g shredded cheddar cheese', 'cheddar cheese'),
  ('korean chili paste', 'gochujang'),
  ('당근', 'carrot'),
  ('양파', 'onion'),
  ('오이', 'cucumber'),
  ('소금', 'salt'),
  ('salt / 鹽', 'salt'),
  ('2g salt / 2g 盐', 'salt'),
  ('2g salt / 盐', 'salt'),
  ('1/2 tsp salt', 'salt'),
  ('盐 2g', 'salt'),
  ('진간장', 'brewed soy sauce'),
  ('soy sauce', 'brewed soy sauce'),
  ('맛술', 'cooking wine'),
  ('식초', 'vinegar'),
  ('空心菜', 'water spinach'),
  ('sour cream / 酸奶油', 'sour cream'),
  ('sour cream 酸奶油', 'sour cream'),
  ('tomato paste / 濃縮番茄膏', 'tomato paste'),
  ('sesame oil / 香油', 'sesame oil'),
  ('small corn tortillas', 'tortillas'),
  ('large flour tortillas', 'tortillas')
) m(old_key, new_key)
join ingredients t on t.name_key = m.new_key and t.merged_into is null
where o.name_key = m.old_key and o.id <> t.id and o.merged_into is null;

commit;

select n.slug, n.name->>'zh' as 名称, n.ingredient_id is not null as 已关联 from ranking_nodes n where n.position = 500 and n.domain = 'food' order by n.slug;
