-- 食材库：加「土豆」（放在谷物里，和红薯一样当主食类）
insert into ranking_nodes (parent_id, domain, slug, name, icon, image_url, position, ingredient_id, blurb, tips)
select p.id, 'food', 'food-grain-potato',
  '{"zh":"土豆","en":"Potato","ko":"감자"}'::jsonb, 'potato',
  'https://images.pexels.com/photos/144248/potatoes-vegetables-erdfrucht-bio-144248.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop',
  coalesce((select position from ranking_nodes where slug = 'food-grain-sweet-potato'), 50) + 1,
  (select coalesce(merged_into, id) from ingredients where name_key = 'potato'),
  jsonb_build_object(
    'zh', '富含钾和维生素 C 的主食型蔬菜，连皮吃纤维更多。可以代替一部分米饭和面。',
    'en', 'A starchy staple rich in potassium and vitamin C; eat the skin for more fibre. It can stand in for some of your rice or noodles.',
    'ko', '칼륨과 비타민 C가 풍부한 주식형 채소예요. 껍질째 먹으면 식이섬유가 더 많고, 밥이나 면을 일부 대신할 수 있어요.'),
  jsonb_build_object(
    'use', jsonb_build_object(
      'zh', E'**炖煮 / 咖喱：**推荐粉质土豆（如韩国「수미」品种），炖久了绵软，能让汤汁自然变浓。\n**清炒 / 凉拌土豆丝：**推荐脆质土豆，切丝后泡水洗去淀粉，大火快炒保持爽脆。\n**蒸 / 烤：**整个带皮蒸或烤，外皮香、里面绵，配一点橄榄油和盐就好吃。\n**土豆泥：**蒸熟趁热压泥，用牛奶或无糖燕麦奶调顺，不放糖也很香甜。\n**煎饼 / 감자전：**擦成细丝或泥，挤掉多余水分，平底锅少油煎到两面金黄。',
      'en', E'**Stews / Curry:** Use floury potatoes (like Korean “Sumi”); they turn soft and naturally thicken the sauce.\n**Stir-Fried / Shredded:** Use waxy potatoes; soak the shreds to rinse off starch, then stir-fry fast over high heat to keep them crisp.\n**Steamed / Roasted:** Cook them whole in their skins — crisp outside, fluffy inside; a little olive oil and salt is all they need.\n**Mashed:** Mash while hot and loosen with milk or unsweetened oat milk; naturally sweet with no sugar.\n**Potato Pancakes:** Grate finely, squeeze out the water and pan-fry in a little oil until golden on both sides.',
      'ko', E'**조림 / 카레:** 분이 많은 감자(수미 등)를 쓰세요. 오래 익히면 부드러워지고 국물이 자연스럽게 걸쭉해져요.\n**감자채볶음:** 단단한 감자를 채 썰어 물에 담가 전분을 빼고, 센 불에 빠르게 볶으면 아삭해요.\n**찜 / 구이:** 껍질째 통으로 찌거나 구우면 겉은 고소하고 속은 포슬포슬해요. 올리브유와 소금이면 충분해요.\n**매시드 포테이토:** 뜨거울 때 으깨서 우유나 무가당 귀리 우유로 농도를 맞추면 설탕 없이도 달큰해요.\n**감자전:** 곱게 갈거나 채 썰어 물기를 꼭 짜고, 팬에 기름을 조금 둘러 앞뒤로 노릇하게 부쳐요.'),
    'choose', jsonb_build_object(
      'zh', E'**外皮：**表皮光滑、紧实，没有皱缩和软烂的地方。\n**颜色：**避开发青、发绿的土豆，绿色部分含龙葵碱。\n**芽眼：**芽眼浅、没有发芽；已经发芽的不要买。\n**手感：**拿起来沉甸甸、捏着硬，说明水分足、新鲜。',
      'en', E'**Skin:** Smooth and firm, with no wrinkles or soft spots.\n**Colour:** Avoid potatoes with green patches — the green parts contain solanine.\n**Eyes:** Shallow eyes and no sprouts; skip any that have already sprouted.\n**Feel:** Heavy for its size and hard to the touch — that means fresh and moist.',
      'ko', E'**껍질:** 매끈하고 단단하며 쭈글쭈글하거나 무른 곳이 없어야 해요.\n**색:** 푸르스름하거나 초록빛이 도는 감자는 피하세요. 초록 부분에 솔라닌이 있어요.\n**눈:** 눈이 얕고 싹이 나지 않은 것을 고르세요. 싹이 난 건 사지 마세요.\n**무게감:** 크기에 비해 묵직하고 단단하면 수분이 많고 신선해요.'),
    'store', jsonb_build_object(
      'zh', E'**常温避光：**放在阴凉、通风、避光的地方（约 7–10℃），可存 2–3 周。\n**不要冷藏：**冷藏会让淀粉变甜、口感变差，高温烹调时也更容易产生丙烯酰胺。\n**远离洋葱：**和洋葱分开放，放在一起两者都更容易发芽、变坏。\n**发芽 / 变绿：**把芽眼和绿色部分彻底挖掉；发芽多或大面积变绿就整个丢掉。\n**切开后：**泡在清水里冷藏，当天用完。',
      'en', E'**Cool and Dark:** Keep in a cool, airy, dark place (about 7–10°C); they last 2–3 weeks.\n**Not in the Fridge:** Cold turns the starch sugary, spoils the texture and makes acrylamide more likely when fried or roasted.\n**Away From Onions:** Store them apart — together, both sprout and spoil faster.\n**Sprouts / Green Spots:** Cut them out completely; throw the potato away if it is heavily sprouted or largely green.\n**Once Cut:** Keep covered in water in the fridge and use the same day.',
      'ko', E'**서늘하고 어두운 곳:** 바람이 잘 통하고 빛이 들지 않는 곳(약 7–10℃)에 두면 2–3주 보관할 수 있어요.\n**냉장 보관 X:** 냉장하면 전분이 당으로 바뀌어 식감이 나빠지고, 튀기거나 구울 때 아크릴아마이드가 생기기 쉬워요.\n**양파와 따로:** 양파와 함께 두면 둘 다 싹이 트고 빨리 상해요.\n**싹 / 초록 부분:** 완전히 도려내고, 싹이 많거나 넓게 초록색이면 버리세요.\n**자른 감자:** 물에 담가 냉장하고 당일에 드세요.'))
from ranking_nodes p where p.slug = 'food-grain'
on conflict (slug) do nothing;

select slug, name->>'zh' as 名称, ingredient_id is not null as 已关联食材 from ranking_nodes where slug = 'food-grain-potato';
