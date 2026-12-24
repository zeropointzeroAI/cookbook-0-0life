-- 食材库：加「玉米淀粉」（放在 辛香调味料 → 基础调味）
insert into ingredients (name_key, name, aliases)
values ('cornstarch', '{"zh":"玉米淀粉","en":"Cornstarch","ko":"옥수수전분"}'::jsonb,
  array['corn starch','淀粉','生粉','玉米生粉','옥수수 전분','전분','전분가루'])
on conflict (name_key) do update set name = excluded.name, aliases = excluded.aliases;

insert into ranking_nodes (parent_id, domain, slug, name, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-season-basics-cornstarch',
  '{"zh":"玉米淀粉","en":"Cornstarch","ko":"옥수수전분"}'::jsonb,
  'https://images.pexels.com/photos/5441099/pexels-photo-5441099.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop',
  90,
  (select coalesce(merged_into, id) from ingredients where name_key = 'cornstarch'),
  jsonb_build_object(
    'zh', E'从玉米胚乳里提取的细白淀粉，用来勾芡、腌肉上浆和让炸物更脆。几乎只含碳水，用量小即可。',
    'en', E'A fine white starch taken from the corn kernel, used to thicken sauces, coat meat and crisp fried food. It is almost all carbs, so a little goes a long way.',
    'ko', E'옥수수 배유에서 뽑은 고운 흰 전분이에요. 소스 농도 맞추기, 고기 밑간, 바삭한 튀김에 써요. 거의 탄수화물이라 조금만 쓰면 돼요.'),
  jsonb_build_object(
    'use', jsonb_build_object(
      'zh', E'**勾芡：**5 g 淀粉兑 15 ml 冷水调匀，起锅前淋入，边倒边搅，煮开即可。\n**腌肉上浆：**200 g 肉片加 5 g 淀粉抓匀，炒出来更嫩滑。\n**酥脆外衣：**炸或煎之前薄薄裹一层，多余的抖掉。\n**注意：**不要直接把干粉撒进热汤里，会结块。',
      'en', E'**Thickening:** Mix 5 g starch with 15 ml cold water, stir it in just before serving and bring back to a boil.\n**Velveting Meat:** Toss 200 g sliced meat with 5 g starch for a tender, silky stir-fry.\n**Crisp Coating:** Dust food lightly before frying or searing and shake off the extra.\n**Watch Out:** Never add the dry powder straight to hot liquid — it clumps.',
      'ko', E'**농도 맞추기:** 전분 5 g을 찬물 15 ml에 풀어 마무리 직전에 넣고, 저으면서 한 번 끓여요.\n**고기 밑간:** 얇게 썬 고기 200 g에 전분 5 g을 버무리면 볶아도 부드러워요.\n**바삭한 튀김옷:** 튀기거나 굽기 전에 얇게 묻히고 남은 가루는 털어요.\n**주의:** 마른 가루를 뜨거운 국물에 바로 넣으면 뭉쳐요.'),
    'choose', jsonb_build_object(
      'zh', E'**配料表：**只写「玉米淀粉」的最好。\n**区分名称：**韩国超市找「옥수수전분」；「옥수수가루」是玉米面，不能代替。\n**状态：**粉质细白、干爽、没有结块。',
      'en', E'**Ingredients:** Ideally just “corn starch”.\n**Check the Name:** In Korea look for 옥수수전분; 옥수수가루 is cornmeal and will not work the same way.\n**Condition:** Fine, white, dry and free of lumps.',
      'ko', E'**원재료:** 「옥수수전분」만 적힌 것이 좋아요.\n**이름 확인:** 「옥수수가루」는 다른 재료라 대신 쓸 수 없어요.\n**상태:** 곱고 하얗고 보송하며 덩어리가 없어야 해요.'),
    'store', jsonb_build_object(
      'zh', E'**密封防潮：**开封后装进密封罐，放阴凉干燥处。\n**用干勺子：**湿勺会让整罐结块、变质。\n**丢弃：**有异味、发霉或生虫就不要用。',
      'en', E'**Airtight and Dry:** Once opened, keep it in a sealed jar in a cool, dry place.\n**Dry Spoon Only:** Moisture makes it clump and spoil.\n**Discard:** If it smells off, shows mould or has insects.',
      'ko', E'**밀폐 보관:** 개봉 후 밀폐 용기에 담아 서늘하고 건조한 곳에 두세요.\n**마른 숟가락:** 물기가 들어가면 뭉치고 상해요.\n**버리기:** 냄새가 이상하거나 곰팡이, 벌레가 생기면 버리세요.'))
from ranking_nodes p where p.slug = 'food-season-basics'
on conflict (slug) do nothing;

select slug, name->>'zh' as 名称, ingredient_id is not null as 已关联食材 from ranking_nodes where slug = 'food-season-basics-cornstarch';
