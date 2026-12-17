-- 奇亚籽早餐布丁 / Chia Seed Breakfast Pudding（0糖0添加：蜂蜜/枫糖浆 → 无糖糖浆）
do $$
declare new_id uuid := gen_random_uuid();
begin
  insert into public.items (id, type, status, source_lang, title, summary, byline, author_id)
  values (new_id, 'recipe', 'published', 'zh',
    '{"zh":"奇亚籽早餐布丁","en":"Chia Seed Breakfast Pudding","ko":"치아씨드 아침 푸딩"}',
    '{"zh":"前一晚 10 分钟拌好，冷藏一夜，早上直接带走。香蕉、蓝莓和坚果酱让每一口都顺滑浓郁。",
      "en":"Ten minutes the night before, chill overnight, grab it in the morning. Banana, blueberries and nut butter make every spoonful smooth and rich.",
      "ko":"전날 밤 10분이면 준비 끝, 냉장고에서 하룻밤 두면 아침에 바로 들고 나가요. 바나나, 블루베리, 견과 버터로 부드럽고 진해요."}',
    '{"name":"0.0LIFE (零点生活)","verified":true,"avatar_url":"https://gpuppqxauriliwdnggzn.supabase.co/storage/v1/object/public/media/legacy/4fbe8583-93fe-4dc2-942c-8e17f9c9bf45/fb0545bb-f4b2-4f8b-b06d-6c487c0b4c24.webp"}',
    null);

  insert into public.recipe_details (item_id, minutes, difficulty, servings, cuisine, ingredients, steps)
  values (new_id, 10, 'easy', 1, 'western',
  '[
    {"group":{"zh":"用料","en":"Ingredients","ko":"재료"}},
    {"amount":"300","unit":"ml","name":{"zh":"无糖杏仁奶","en":"unsweetened almond milk","ko":"무가당 아몬드 우유"}},
    {"amount":"120","unit":"g","name":{"zh":"香蕉（1 根）","en":"banana (1 medium)","ko":"바나나 (1개)"}},
    {"amount":"16","unit":"g","name":{"zh":"无糖杏仁酱或花生酱（1 大匙，配料只有坚果）","en":"unsweetened almond or peanut butter (1 tbsp, nuts only)","ko":"무가당 아몬드버터 또는 땅콩버터 (1큰술, 견과만)"}},
    {"amount":"5","unit":"g","name":{"zh":"无糖糖浆（1 小匙，代替蜂蜜或枫糖浆）","en":"sugar-free syrup (1 tsp, instead of honey or maple syrup)","ko":"무설탕 시럽 (1작은술, 꿀·메이플 시럽 대신)"}},
    {"amount":"60","unit":"g","name":{"zh":"冷冻蓝莓（1 把）","en":"frozen blueberries (1 handful)","ko":"냉동 블루베리 (1줌)"}},
    {"amount":"50","unit":"g","name":{"zh":"奇亚籽（5 大匙）","en":"chia seeds (5 tbsp)","ko":"치아씨드 (5큰술)"}},
    {"group":{"zh":"可选配料","en":"Optional toppings","ko":"토핑 (선택)"}},
    {"amount":"","unit":"","name":{"zh":"新鲜水果、无糖燕麦片","en":"fresh fruit, unsweetened oats or muesli","ko":"생과일, 무가당 오트밀"}}
  ]',
  '[
    {"text":{"zh":"把杏仁奶、香蕉、坚果酱、无糖糖浆和冷冻蓝莓放进搅拌机，打到细腻顺滑。",
             "en":"Put the almond milk, banana, nut butter, sugar-free syrup and frozen blueberries in a blender and blend until silky smooth.",
             "ko":"아몬드 우유, 바나나, 견과 버터, 무설탕 시럽, 냉동 블루베리를 블렌더에 넣고 곱고 부드럽게 갈아요."}},
    {"text":{"zh":"倒进玻璃杯或带盖的罐子，加入奇亚籽拌匀。",
             "en":"Pour it into a glass or a jar with a lid and stir in the chia seeds.",
             "ko":"유리컵이나 뚜껑 있는 병에 붓고 치아씨드를 넣어 잘 섞어요."}},
    {"text":{"zh":"盖好放冰箱过夜，或至少 6 小时，让奇亚籽吸水膨胀、凝固成布丁。可以直接吃，也可以撒上新鲜水果和燕麦片。",
             "en":"Cover and refrigerate overnight, or at least 6 hours, until the chia seeds swell and it sets. Eat as is, or top with fresh fruit and oats.",
             "ko":"뚜껑을 덮어 냉장고에서 하룻밤, 최소 6시간 두면 치아씨드가 불어 푸딩처럼 굳어요. 그대로 먹거나 생과일과 오트밀을 올려요."}}
  ]');

  insert into public.item_categories (item_id, category_id)
  select new_id, id from public.categories where type = 'recipe' and slug in ('western', 'no-sugar');
end $$;
