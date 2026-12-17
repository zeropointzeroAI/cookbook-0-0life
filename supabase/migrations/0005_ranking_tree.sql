-- =====================================================================
-- 0.0_Cook  —  排行榜分类树（食物 / 用品 / 美妆）
-- 一张表存整棵树：大泡泡 → 大类 → 第二层（如颜色）→ 第三层（具体食材）
-- 叶子可以关联「食材库」里的一个食材，详情页就用它的商品排行
-- 用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可重复运行，不会重复插入）
-- =====================================================================

create table if not exists public.ranking_nodes (
  id            uuid primary key default gen_random_uuid(),
  parent_id     uuid references public.ranking_nodes (id) on delete cascade,
  domain        text not null check (domain in ('food', 'tools', 'beauty')),
  slug          text not null unique,                  -- 稳定的英文代号，如 food-veg-green-broccoli
  name          jsonb not null default '{}'::jsonb,     -- {"zh": "西兰花", "en": "Broccoli", "ko": "브로콜리"}
  icon          text,                                  -- 像素图标代号，多个用逗号分开（大类用 4 个）
  position      integer not null default 0,            -- 同一层里的顺序
  layout        jsonb,                                 -- 泡泡位置（只有大类用）：{"x": -0.5, "y": -1}
  soon          boolean not null default false,        -- 即将上线（如美妆）
  is_hidden     boolean not null default false,
  ingredient_id uuid references public.ingredients (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists ranking_nodes_parent on public.ranking_nodes (parent_id, position);

alter table public.ranking_nodes enable row level security;
drop policy if exists ranking_nodes_read on public.ranking_nodes;
drop policy if exists ranking_nodes_write on public.ranking_nodes;
create policy ranking_nodes_read  on public.ranking_nodes for select using (not is_hidden or public.is_admin());
create policy ranking_nodes_write on public.ranking_nodes for all using (public.is_admin()) with check (public.is_admin());
grant select on public.ranking_nodes to anon, authenticated;
grant insert, update, delete on public.ranking_nodes to authenticated;

-- 用到某个食材的已发布菜谱（按菜谱食材里的英文 / 中文 / 韩文名匹配，不分大小写）
create or replace function public.recipes_using_names(_names text[])
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct i.id
  from public.items i
  join public.recipe_details r on r.item_id = i.id
  cross join lateral jsonb_array_elements(r.ingredients) e
  where i.status = 'published'
    and jsonb_typeof(e -> 'name') = 'object'
    and exists (
      select 1 from unnest(_names) n
      where length(n) >= 2 and (
        lower(e -> 'name' ->> 'en') like '%' || lower(n) || '%'
        or (e -> 'name' ->> 'zh') like '%' || n || '%'
        or (e -> 'name' ->> 'ko') like '%' || n || '%'
      )
    );
$$;
grant execute on function public.recipes_using_names(text[]) to anon, authenticated;

-- 初始数据（来自已确认的 Demo）
insert into public.ranking_nodes (id, parent_id, domain, slug, name, icon, position, layout, soon) values
  ('104e1ae9-8e71-5ad5-947f-01cc4b4d4739', null, 'food', 'food', '{"zh": "食物", "en": "Food"}'::jsonb, 'rice,apple,carrot,egg', 0, null, false),
  ('91824035-3036-5a30-86b0-fb20e02c6842', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-grain', '{"zh": "谷物", "en": "Grains"}'::jsonb, 'rice,bread,corn,oats', 0, '{"x": -1, "y": 0}'::jsonb, false),
  ('9d8c1c2c-19fb-5e7f-a5be-33b7768d05f3', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-rice', '{"zh": "大米", "en": "Rice"}'::jsonb, 'rice', 0, null, false),
  ('900a3570-5707-582c-a33f-ba493c7ed42a', '9d8c1c2c-19fb-5e7f-a5be-33b7768d05f3', 'food', 'food-grain-rice-white-rice', '{"zh": "白米", "en": "White rice"}'::jsonb, 'whiteRice', 0, null, false),
  ('c7401934-d25d-5db2-832e-8423cfea455b', '9d8c1c2c-19fb-5e7f-a5be-33b7768d05f3', 'food', 'food-grain-rice-brown-rice', '{"zh": "糙米", "en": "Brown rice"}'::jsonb, 'brownRice', 1, null, false),
  ('a84b5f92-62fd-5619-893c-6194a67adf5a', '9d8c1c2c-19fb-5e7f-a5be-33b7768d05f3', 'food', 'food-grain-rice-glutinous-rice', '{"zh": "糯米", "en": "Glutinous rice"}'::jsonb, 'glutinous', 2, null, false),
  ('afe11d71-368b-5992-bf2e-01ff7d4a0098', '9d8c1c2c-19fb-5e7f-a5be-33b7768d05f3', 'food', 'food-grain-rice-mixed-grains', '{"zh": "杂粮米", "en": "Mixed grains"}'::jsonb, 'mixedRice', 3, null, false),
  ('76d89b98-38b3-562d-ae10-6a2f5c6b65d8', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-oats', '{"zh": "燕麦", "en": "Oats"}'::jsonb, 'oats', 1, null, false),
  ('890de4fa-488b-5804-ac0d-cb6316201e6f', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-whole-wheat-bread', '{"zh": "全麦面包", "en": "Whole-wheat bread"}'::jsonb, 'bread', 2, null, false),
  ('eb50dba1-085c-5d73-b57c-e0f1c3a76ffb', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-pasta', '{"zh": "意面", "en": "Pasta"}'::jsonb, 'pasta', 3, null, false),
  ('b3cbdabb-2f43-5eef-9d4b-9e6b3bd9b037', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-corn', '{"zh": "玉米", "en": "Corn"}'::jsonb, 'corn', 4, null, false),
  ('90052a6b-5d10-5c1d-b4bf-129f3d8b4374', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-sweet-potato', '{"zh": "红薯", "en": "Sweet potato"}'::jsonb, 'sweetPotato', 5, null, false),
  ('28c85ac4-015b-5ac3-afb9-39d3f9459eca', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-rice-cakes', '{"zh": "年糕", "en": "Rice cakes"}'::jsonb, 'ricecake', 6, null, false),
  ('2ee62f6c-8074-587a-a4c0-a2ef39e99fb7', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-buckwheat-noodles', '{"zh": "荞麦面", "en": "Buckwheat noodles"}'::jsonb, 'buckwheat', 7, null, false),
  ('67731b12-5ea2-5696-a388-f1d454cf6dda', '91824035-3036-5a30-86b0-fb20e02c6842', 'food', 'food-grain-quinoa', '{"zh": "藜麦", "en": "Quinoa"}'::jsonb, 'quinoa', 8, null, false),
  ('54cac26d-ef26-58c8-8649-51e7dc732b8a', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-veg', '{"zh": "蔬菜", "en": "Vegetables"}'::jsonb, 'broccoli,tomato,carrot,eggplant', 1, '{"x": -0.5, "y": 1}'::jsonb, false),
  ('1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', '54cac26d-ef26-58c8-8649-51e7dc732b8a', 'food', 'food-veg-green', '{"zh": "绿色", "en": "Green"}'::jsonb, 'broccoli', 0, null, false),
  ('c2267f5b-c720-52bf-ab8a-687cf531baf0', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-broccoli', '{"zh": "西兰花", "en": "Broccoli"}'::jsonb, 'broccoli', 0, null, false),
  ('cfcb8580-d144-53f2-8f7a-944e25814c52', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-spinach', '{"zh": "菠菜", "en": "Spinach"}'::jsonb, 'spinach', 1, null, false),
  ('352130b6-a895-5728-8229-cc75a1f7682d', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-lettuce', '{"zh": "生菜", "en": "Lettuce"}'::jsonb, 'lettuce', 2, null, false),
  ('38538219-b8bb-582d-8ad3-0036353a1e18', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-cucumber', '{"zh": "黄瓜", "en": "Cucumber"}'::jsonb, 'cucumber', 3, null, false),
  ('ff71a89d-71f3-5409-a524-f91a010cf76c', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-zucchini', '{"zh": "西葫芦", "en": "Zucchini"}'::jsonb, 'zucchini', 4, null, false),
  ('6906c111-e5a0-548a-aa34-32fd70a67226', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-green-pepper', '{"zh": "青椒", "en": "Green pepper"}'::jsonb, 'greenPepper', 5, null, false),
  ('29025a8c-8e88-5d9e-ba3d-1027990898b4', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-asparagus', '{"zh": "芦笋", "en": "Asparagus"}'::jsonb, 'asparagus', 6, null, false),
  ('41b123dc-f7be-5002-9961-48a3d5f8bf1f', '1c3eac5a-06cd-50b5-9cbb-295b7cf4132a', 'food', 'food-veg-green-green-onion', '{"zh": "大葱", "en": "Green onion"}'::jsonb, 'greenOnion', 7, null, false),
  ('57c5f0ea-ecca-5d00-9095-bc60fc535ac9', '54cac26d-ef26-58c8-8649-51e7dc732b8a', 'food', 'food-veg-red', '{"zh": "红色", "en": "Red"}'::jsonb, 'tomato', 1, null, false),
  ('da9721db-d8cd-517a-9abd-ef9165a81cca', '57c5f0ea-ecca-5d00-9095-bc60fc535ac9', 'food', 'food-veg-red-tomato', '{"zh": "番茄", "en": "Tomato"}'::jsonb, 'tomato', 0, null, false),
  ('5d2ba435-84ca-594f-9edc-40f1eaa5720b', '57c5f0ea-ecca-5d00-9095-bc60fc535ac9', 'food', 'food-veg-red-red-pepper', '{"zh": "红彩椒", "en": "Red pepper"}'::jsonb, 'pepper', 1, null, false),
  ('e1b6bdf1-9107-5031-82fe-f4757300cd8b', '57c5f0ea-ecca-5d00-9095-bc60fc535ac9', 'food', 'food-veg-red-chili', '{"zh": "辣椒", "en": "Chili"}'::jsonb, 'chili', 2, null, false),
  ('7e6e8c3a-e246-513c-a011-652bd3f0e721', '57c5f0ea-ecca-5d00-9095-bc60fc535ac9', 'food', 'food-veg-red-beet', '{"zh": "甜菜", "en": "Beet"}'::jsonb, 'beet', 3, null, false),
  ('2601891e-884f-5f37-90d5-bd6db29936ef', '57c5f0ea-ecca-5d00-9095-bc60fc535ac9', 'food', 'food-veg-red-red-radish', '{"zh": "樱桃萝卜", "en": "Red radish"}'::jsonb, 'redRadish', 4, null, false),
  ('5f32eb13-042e-50ac-ade5-2b5592899971', '54cac26d-ef26-58c8-8649-51e7dc732b8a', 'food', 'food-veg-yellow-orange', '{"zh": "黄色", "en": "Yellow & orange"}'::jsonb, 'carrot', 2, null, false),
  ('469c10c3-092e-5a65-a34b-48206510fa31', '5f32eb13-042e-50ac-ade5-2b5592899971', 'food', 'food-veg-yellow-orange-carrot', '{"zh": "胡萝卜", "en": "Carrot"}'::jsonb, 'carrot', 0, null, false),
  ('d98bc447-9b50-547d-bf68-97f9f6905463', '5f32eb13-042e-50ac-ade5-2b5592899971', 'food', 'food-veg-yellow-orange-pumpkin', '{"zh": "南瓜", "en": "Pumpkin"}'::jsonb, 'pumpkin', 1, null, false),
  ('c5240f41-8b7c-5ad6-bd6f-69059dc7e753', '5f32eb13-042e-50ac-ade5-2b5592899971', 'food', 'food-veg-yellow-orange-yellow-pepper', '{"zh": "黄彩椒", "en": "Yellow pepper"}'::jsonb, 'yellowPepper', 2, null, false),
  ('8f39732e-bcb5-5940-8453-f2f49297b08c', '54cac26d-ef26-58c8-8649-51e7dc732b8a', 'food', 'food-veg-white', '{"zh": "白色", "en": "White"}'::jsonb, 'mushroom', 3, null, false),
  ('18a83989-0766-584d-a92a-c72d56b22f6b', '8f39732e-bcb5-5940-8453-f2f49297b08c', 'food', 'food-veg-white-napa-cabbage', '{"zh": "白菜", "en": "Napa cabbage"}'::jsonb, 'cabbage', 0, null, false),
  ('50b20586-8ee9-5db6-9ae9-bd925daff2c9', '8f39732e-bcb5-5940-8453-f2f49297b08c', 'food', 'food-veg-white-radish', '{"zh": "白萝卜", "en": "Radish"}'::jsonb, 'radish', 1, null, false),
  ('4b3447f2-1c08-59a5-b40d-d2f81bf27548', '8f39732e-bcb5-5940-8453-f2f49297b08c', 'food', 'food-veg-white-onion', '{"zh": "洋葱", "en": "Onion"}'::jsonb, 'onion', 2, null, false),
  ('5677e1b0-0557-5567-bbf8-faae6c215c57', '8f39732e-bcb5-5940-8453-f2f49297b08c', 'food', 'food-veg-white-garlic', '{"zh": "大蒜", "en": "Garlic"}'::jsonb, 'garlic', 3, null, false),
  ('4cf58f7d-1dfa-54d5-a522-7fe7ae695278', '8f39732e-bcb5-5940-8453-f2f49297b08c', 'food', 'food-veg-white-cauliflower', '{"zh": "菜花", "en": "Cauliflower"}'::jsonb, 'cauliflower', 4, null, false),
  ('d675da42-8311-5180-8ae1-e2909370e385', '8f39732e-bcb5-5940-8453-f2f49297b08c', 'food', 'food-veg-white-mushroom', '{"zh": "蘑菇", "en": "Mushroom"}'::jsonb, 'mushroom', 5, null, false),
  ('4f6d0fd4-bc23-5349-8ead-1829fda280a1', '54cac26d-ef26-58c8-8649-51e7dc732b8a', 'food', 'food-veg-black-purple', '{"zh": "黑紫色", "en": "Black & purple"}'::jsonb, 'eggplant', 4, null, false),
  ('656e86d6-2def-5d80-8f0e-9c6840cf5436', '4f6d0fd4-bc23-5349-8ead-1829fda280a1', 'food', 'food-veg-black-purple-eggplant', '{"zh": "茄子", "en": "Eggplant"}'::jsonb, 'eggplant', 0, null, false),
  ('267693f3-2ecc-5a78-93d4-c5a511c6a399', '4f6d0fd4-bc23-5349-8ead-1829fda280a1', 'food', 'food-veg-black-purple-purple-cabbage', '{"zh": "紫甘蓝", "en": "Purple cabbage"}'::jsonb, 'purpleCabbage', 1, null, false),
  ('8890222a-d767-5230-a348-60f85e77fc1c', '4f6d0fd4-bc23-5349-8ead-1829fda280a1', 'food', 'food-veg-black-purple-shiitake', '{"zh": "香菇", "en": "Shiitake"}'::jsonb, 'shiitake', 2, null, false),
  ('80cf229a-67d1-5574-a722-83bb45fa4664', '4f6d0fd4-bc23-5349-8ead-1829fda280a1', 'food', 'food-veg-black-purple-wood-ear', '{"zh": "黑木耳", "en": "Wood ear"}'::jsonb, 'woodEar', 3, null, false),
  ('d4091511-3695-5ae6-b48d-ede173846359', '4f6d0fd4-bc23-5349-8ead-1829fda280a1', 'food', 'food-veg-black-purple-kelp', '{"zh": "海带", "en": "Kelp"}'::jsonb, 'kelp', 4, null, false),
  ('dab89831-b947-50b4-a399-7918694b7e70', '4f6d0fd4-bc23-5349-8ead-1829fda280a1', 'food', 'food-veg-black-purple-laver', '{"zh": "海苔", "en": "Laver"}'::jsonb, 'laver', 5, null, false),
  ('7e2ea6d4-4d4b-51e1-ae42-289983667184', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-fruit', '{"zh": "水果", "en": "Fruit"}'::jsonb, 'apple,banana,greenGrape,blueberry', 2, '{"x": 0.5, "y": 1}'::jsonb, false),
  ('a08a1e43-cb0f-5458-b243-51638c510b21', '7e2ea6d4-4d4b-51e1-ae42-289983667184', 'food', 'food-fruit-red', '{"zh": "红色", "en": "Red"}'::jsonb, 'apple', 0, null, false),
  ('d7486f4c-4404-57d3-bd25-e3342ff36c86', 'a08a1e43-cb0f-5458-b243-51638c510b21', 'food', 'food-fruit-red-apple', '{"zh": "苹果", "en": "Apple"}'::jsonb, 'apple', 0, null, false),
  ('7ef8b5b6-43ed-5865-b2fd-65726aa8166c', 'a08a1e43-cb0f-5458-b243-51638c510b21', 'food', 'food-fruit-red-strawberry', '{"zh": "草莓", "en": "Strawberry"}'::jsonb, 'strawberry', 1, null, false),
  ('777bd48a-4908-56e0-a45a-e64dea33ee6e', 'a08a1e43-cb0f-5458-b243-51638c510b21', 'food', 'food-fruit-red-cherry', '{"zh": "樱桃", "en": "Cherry"}'::jsonb, 'cherry', 2, null, false),
  ('7e9a6875-e007-5323-88c7-5932d3471913', 'a08a1e43-cb0f-5458-b243-51638c510b21', 'food', 'food-fruit-red-raspberry', '{"zh": "树莓", "en": "Raspberry"}'::jsonb, 'raspberry', 3, null, false),
  ('86abb98e-176c-5550-89e9-414ce2c6a9ec', 'a08a1e43-cb0f-5458-b243-51638c510b21', 'food', 'food-fruit-red-watermelon', '{"zh": "西瓜", "en": "Watermelon"}'::jsonb, 'watermelon', 4, null, false),
  ('644d5c2e-e78c-5e04-9641-1c75955913ea', 'a08a1e43-cb0f-5458-b243-51638c510b21', 'food', 'food-fruit-red-seedless-red-grapes', '{"zh": "无籽红提", "en": "Seedless red grapes"}'::jsonb, 'redGrape', 5, null, false),
  ('aceb8939-14b9-5fc3-a657-d4b056483131', '7e2ea6d4-4d4b-51e1-ae42-289983667184', 'food', 'food-fruit-yellow-orange', '{"zh": "黄色", "en": "Yellow & orange"}'::jsonb, 'banana', 1, null, false),
  ('d7afa409-59d9-5589-b11e-8e7e7e42e436', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-banana', '{"zh": "香蕉", "en": "Banana"}'::jsonb, 'banana', 0, null, false),
  ('7fe1c725-d303-57a5-ab93-83a9c5950e6c', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-orange', '{"zh": "橙子", "en": "Orange"}'::jsonb, 'orange', 1, null, false),
  ('2d0beba3-67ca-500d-92cc-1f0356d90212', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-mandarin', '{"zh": "橘子", "en": "Mandarin"}'::jsonb, 'mandarin', 2, null, false),
  ('a0f1c7a1-8102-534e-b2cd-cc7afbc32967', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-lemon', '{"zh": "柠檬", "en": "Lemon"}'::jsonb, 'lemon', 3, null, false),
  ('8dc01c98-e7ff-5149-992f-526f9c5f5c70', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-mango', '{"zh": "芒果", "en": "Mango"}'::jsonb, 'mango', 4, null, false),
  ('9d3a8690-a1ec-5c81-8fe4-1b756415c6f9', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-pineapple', '{"zh": "菠萝", "en": "Pineapple"}'::jsonb, 'pineapple', 5, null, false),
  ('7bd326dc-dea8-51b5-b1cb-a7f73557a086', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-papaya', '{"zh": "木瓜", "en": "Papaya"}'::jsonb, 'papaya', 6, null, false),
  ('4ad909ff-ac81-59f0-98a5-dced9a2fcfac', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-peach', '{"zh": "桃", "en": "Peach"}'::jsonb, 'peach', 7, null, false),
  ('dfd56315-7c15-5d6d-a59d-da4f7afe3457', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-golden-melon', '{"zh": "黄金瓜", "en": "Golden melon"}'::jsonb, 'goldMelon', 8, null, false),
  ('82cb4d84-b90f-5100-9632-b8be2d89ccee', 'aceb8939-14b9-5fc3-a657-d4b056483131', 'food', 'food-fruit-yellow-orange-cantaloupe', '{"zh": "哈密瓜", "en": "Cantaloupe"}'::jsonb, 'cantaloupe', 9, null, false),
  ('a1e43005-7ba6-5255-9957-939245257e3d', '7e2ea6d4-4d4b-51e1-ae42-289983667184', 'food', 'food-fruit-green', '{"zh": "绿色", "en": "Green"}'::jsonb, 'greenGrape', 2, null, false),
  ('b6f00da1-b9a0-5af6-9583-2a016a5635de', 'a1e43005-7ba6-5255-9957-939245257e3d', 'food', 'food-fruit-green-shine-muscat', '{"zh": "阳光玫瑰", "en": "Shine Muscat"}'::jsonb, 'shineMuscat', 0, null, false),
  ('bbbde793-9a2c-5054-9196-cf5df1946199', 'a1e43005-7ba6-5255-9957-939245257e3d', 'food', 'food-fruit-green-green-grapes', '{"zh": "青提", "en": "Green grapes"}'::jsonb, 'greenGrape', 1, null, false),
  ('165656c9-95e1-57fc-b3b0-2b0761d5a451', 'a1e43005-7ba6-5255-9957-939245257e3d', 'food', 'food-fruit-green-kiwi', '{"zh": "猕猴桃", "en": "Kiwi"}'::jsonb, 'kiwi', 2, null, false),
  ('b3531ee7-f359-5c42-bd61-deb4a660aa7f', 'a1e43005-7ba6-5255-9957-939245257e3d', 'food', 'food-fruit-green-lime', '{"zh": "青柠", "en": "Lime"}'::jsonb, 'lime', 3, null, false),
  ('aa1d60d4-940b-5d0f-9b2d-63f3bae79c71', '7e2ea6d4-4d4b-51e1-ae42-289983667184', 'food', 'food-fruit-white', '{"zh": "白色", "en": "White"}'::jsonb, 'whitePear', 3, null, false),
  ('991fefb2-7237-5bc8-8dfe-a15108c37d05', 'aa1d60d4-940b-5d0f-9b2d-63f3bae79c71', 'food', 'food-fruit-white-pear', '{"zh": "梨", "en": "Pear"}'::jsonb, 'whitePear', 0, null, false),
  ('df16ee38-c4ef-5b01-aad5-1f87df352cc6', 'aa1d60d4-940b-5d0f-9b2d-63f3bae79c71', 'food', 'food-fruit-white-lychee', '{"zh": "荔枝", "en": "Lychee"}'::jsonb, 'lychee', 1, null, false),
  ('f1f6e68c-322e-5a57-bf94-f7b8054e013e', 'aa1d60d4-940b-5d0f-9b2d-63f3bae79c71', 'food', 'food-fruit-white-mangosteen', '{"zh": "山竹", "en": "Mangosteen"}'::jsonb, 'mangosteen', 2, null, false),
  ('b6737cb6-e436-5c52-a456-5326671943de', '7e2ea6d4-4d4b-51e1-ae42-289983667184', 'food', 'food-fruit-black-purple', '{"zh": "黑紫色", "en": "Black & purple"}'::jsonb, 'blueberry', 4, null, false),
  ('1c0d4abc-ab2d-55ee-b648-9ec6d46f385f', 'b6737cb6-e436-5c52-a456-5326671943de', 'food', 'food-fruit-black-purple-blueberry', '{"zh": "蓝莓", "en": "Blueberry"}'::jsonb, 'blueberry', 0, null, false),
  ('61e7d45e-1839-5ec6-8b54-85a3ca40ea18', 'b6737cb6-e436-5c52-a456-5326671943de', 'food', 'food-fruit-black-purple-black-grapes', '{"zh": "黑提", "en": "Black grapes"}'::jsonb, 'blackGrape', 1, null, false),
  ('9fdc54b0-f498-521b-80b6-b161346f93aa', 'b6737cb6-e436-5c52-a456-5326671943de', 'food', 'food-fruit-black-purple-plum', '{"zh": "李子", "en": "Plum"}'::jsonb, 'plum', 2, null, false),
  ('1a587b14-4ac6-5fbd-b9c6-c217847aa29d', 'b6737cb6-e436-5c52-a456-5326671943de', 'food', 'food-fruit-black-purple-raisins', '{"zh": "葡萄干", "en": "Raisins"}'::jsonb, 'raisin', 3, null, false),
  ('baf0ece3-837e-544a-9c97-5b73ea94a1d4', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-protein', '{"zh": "肉蛋鱼豆", "en": "Meat, eggs, fish & beans"}'::jsonb, 'beef,egg,fish,beans', 3, '{"x": 0, "y": 0}'::jsonb, false),
  ('94b5fa2a-5968-5874-b79e-c8fa17a8ce60', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-beef', '{"zh": "牛肉", "en": "Beef"}'::jsonb, 'beef', 0, null, false),
  ('efecb205-442a-5428-9c31-5eb78095bab6', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-pork', '{"zh": "猪肉", "en": "Pork"}'::jsonb, 'pork', 1, null, false),
  ('015e7165-2acd-5a1f-ae35-ffd2ec2ecb8e', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-chicken', '{"zh": "鸡肉", "en": "Chicken"}'::jsonb, 'chicken', 2, null, false),
  ('432e3072-9533-568d-b4b9-d91aaf53c620', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-eggs', '{"zh": "鸡蛋", "en": "Eggs"}'::jsonb, 'egg', 3, null, false),
  ('2c4ac3d1-c096-506e-948f-afb02e7bec28', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-fish', '{"zh": "鱼", "en": "Fish"}'::jsonb, 'fish', 4, null, false),
  ('4c53b0d6-cc9a-5fc9-acba-3077dac680b2', '2c4ac3d1-c096-506e-948f-afb02e7bec28', 'food', 'food-protein-fish-salmon', '{"zh": "三文鱼", "en": "Salmon"}'::jsonb, 'salmon', 0, null, false),
  ('cec88153-4514-5cee-bbf8-42cee64dffbd', '2c4ac3d1-c096-506e-948f-afb02e7bec28', 'food', 'food-protein-fish-cod', '{"zh": "鳕鱼", "en": "Cod"}'::jsonb, 'cod', 1, null, false),
  ('63e1d957-ae80-53cc-a84a-a1dbd457aec2', '2c4ac3d1-c096-506e-948f-afb02e7bec28', 'food', 'food-protein-fish-tuna', '{"zh": "金枪鱼", "en": "Tuna"}'::jsonb, 'tuna', 2, null, false),
  ('8fe7d7c6-4f15-5b61-93bb-ff000bab218e', '2c4ac3d1-c096-506e-948f-afb02e7bec28', 'food', 'food-protein-fish-mackerel', '{"zh": "青花鱼", "en": "Mackerel"}'::jsonb, 'mackerel', 3, null, false),
  ('450c7915-9255-5b7a-9a3b-70aa0bc949e8', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-shrimp', '{"zh": "虾", "en": "Shrimp"}'::jsonb, 'shrimp', 5, null, false),
  ('5fb2a273-a50f-57ca-927c-8d8ff9996c14', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-tofu', '{"zh": "豆腐", "en": "Tofu"}'::jsonb, 'tofu', 6, null, false),
  ('712a6843-a872-56b7-bc0c-06bd63dd22cf', 'baf0ece3-837e-544a-9c97-5b73ea94a1d4', 'food', 'food-protein-beans', '{"zh": "豆类", "en": "Beans"}'::jsonb, 'beans', 7, null, false),
  ('2c381e62-d067-5e8d-9ae5-25abea9d51d1', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-red-beans', '{"zh": "红豆", "en": "Red beans"}'::jsonb, 'redBeans', 0, null, false),
  ('a18dba7f-306a-5810-93cf-aca7ba33fdc7', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-soybeans', '{"zh": "黄豆", "en": "Soybeans"}'::jsonb, 'soybeans', 1, null, false),
  ('7a52f82f-f3c1-5f7b-ae46-78ea3922d0fb', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-mung-beans', '{"zh": "绿豆", "en": "Mung beans"}'::jsonb, 'mungBeans', 2, null, false),
  ('27ce6eb9-0dfe-52c2-913d-5da4a12df8aa', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-soybean-sprouts', '{"zh": "黄豆芽", "en": "Soybean sprouts"}'::jsonb, 'soySprouts', 3, null, false),
  ('113c4c94-67c5-55a2-8b02-ecf0a11f2861', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-mung-bean-sprouts', '{"zh": "绿豆芽", "en": "Mung bean sprouts"}'::jsonb, 'mungSprouts', 4, null, false),
  ('5b1da2e2-5e97-5f29-92d4-99f22e2d3bfe', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-snow-peas', '{"zh": "荷兰豆", "en": "Snow peas"}'::jsonb, 'snowPeas', 5, null, false),
  ('1a01a849-574a-5b37-873f-41eacfc4d12f', '712a6843-a872-56b7-bc0c-06bd63dd22cf', 'food', 'food-protein-beans-green-peas', '{"zh": "豌豆", "en": "Green peas"}'::jsonb, 'greenPeas', 6, null, false),
  ('9929b8ee-b746-5272-b7e7-61662a86058b', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-dairy', '{"zh": "奶类", "en": "Dairy"}'::jsonb, 'milk,cheese,butter', 4, '{"x": 1, "y": 0}'::jsonb, false),
  ('fa6ac8df-1204-5a3e-a8cb-26314afc6682', '9929b8ee-b746-5272-b7e7-61662a86058b', 'food', 'food-dairy-milk', '{"zh": "牛奶", "en": "Milk"}'::jsonb, 'milk', 0, null, false),
  ('4c986f4e-948f-5491-9410-f414bea3defa', '9929b8ee-b746-5272-b7e7-61662a86058b', 'food', 'food-dairy-cheese', '{"zh": "奶酪", "en": "Cheese"}'::jsonb, 'cheese', 1, null, false),
  ('0d62738c-25df-580e-b4f5-f91e12362c74', '4c986f4e-948f-5491-9410-f414bea3defa', 'food', 'food-dairy-cheese-cheddar', '{"zh": "切达", "en": "Cheddar"}'::jsonb, 'cheddar', 0, null, false),
  ('5a386bee-0e66-5d90-860c-870794b1e546', '4c986f4e-948f-5491-9410-f414bea3defa', 'food', 'food-dairy-cheese-mozzarella', '{"zh": "马苏里拉", "en": "Mozzarella"}'::jsonb, 'mozzarella', 1, null, false),
  ('e7ca998d-d281-51bb-bb70-b87f0ce6fa68', '4c986f4e-948f-5491-9410-f414bea3defa', 'food', 'food-dairy-cheese-parmesan', '{"zh": "帕玛森", "en": "Parmesan"}'::jsonb, 'parmesan', 2, null, false),
  ('e088b26f-beb2-5886-ac08-ba5bf80b9ac7', '4c986f4e-948f-5491-9410-f414bea3defa', 'food', 'food-dairy-cheese-cream-cheese', '{"zh": "奶油奶酪", "en": "Cream cheese"}'::jsonb, 'creamCheese', 3, null, false),
  ('79a401be-2a86-50cc-b426-976a13de1ea4', '9929b8ee-b746-5272-b7e7-61662a86058b', 'food', 'food-dairy-yogurt', '{"zh": "酸奶", "en": "Yogurt"}'::jsonb, 'yogurt', 2, null, false),
  ('9aae8e01-5001-5714-8195-705c1d5c6106', '9929b8ee-b746-5272-b7e7-61662a86058b', 'food', 'food-dairy-butter', '{"zh": "黄油", "en": "Butter"}'::jsonb, 'butter', 3, null, false),
  ('731f7e87-b03b-556d-88db-d02985c47da1', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-fat', '{"zh": "油脂坚果", "en": "Healthy fats & nuts"}'::jsonb, 'oliveOil,peanutButter,walnut', 5, '{"x": -0.5, "y": -1}'::jsonb, false),
  ('8b718c12-3271-5e4a-ae71-03190f703c51', '731f7e87-b03b-556d-88db-d02985c47da1', 'food', 'food-fat-olive-oil', '{"zh": "橄榄油", "en": "Olive oil"}'::jsonb, 'oliveOil', 0, null, false),
  ('dbe3311f-d536-5f8c-8a9b-155034f55779', '731f7e87-b03b-556d-88db-d02985c47da1', 'food', 'food-fat-sesame-oil', '{"zh": "芝麻油", "en": "Sesame oil"}'::jsonb, 'sesameOil', 1, null, false),
  ('50968884-714d-5f5b-9f0b-a5586c5923c8', '731f7e87-b03b-556d-88db-d02985c47da1', 'food', 'food-fat-peanut-butter', '{"zh": "花生酱", "en": "Peanut butter"}'::jsonb, 'peanutButter', 2, null, false),
  ('9226c627-5173-56fe-8dba-d5fbb0931a3b', '731f7e87-b03b-556d-88db-d02985c47da1', 'food', 'food-fat-almonds', '{"zh": "杏仁", "en": "Almonds"}'::jsonb, 'almond', 3, null, false),
  ('324e9a86-5020-5ab6-8a92-cc5aacc25759', '731f7e87-b03b-556d-88db-d02985c47da1', 'food', 'food-fat-walnuts', '{"zh": "核桃", "en": "Walnuts"}'::jsonb, 'walnut', 4, null, false),
  ('53e08370-5087-562c-82d3-0abe6c5eca97', '731f7e87-b03b-556d-88db-d02985c47da1', 'food', 'food-fat-chia-seeds', '{"zh": "奇亚籽", "en": "Chia seeds"}'::jsonb, 'chia', 5, null, false),
  ('87d6632b-bb1a-5895-a840-068ab7f04022', '104e1ae9-8e71-5ad5-947f-01cc4b4d4739', 'food', 'food-season', '{"zh": "辛香调味料", "en": "Seasonings"}'::jsonb, 'soySauce,blackPepper,garlic,basil', 6, '{"x": 0.5, "y": -1}'::jsonb, false),
  ('29dbdee2-560c-585f-98f1-1bb0538dcbb3', '87d6632b-bb1a-5895-a840-068ab7f04022', 'food', 'food-season-basics', '{"zh": "基础调味", "en": "Basics"}'::jsonb, 'salt', 0, null, false),
  ('10af9d93-9310-5ec2-9fef-771506426914', '29dbdee2-560c-585f-98f1-1bb0538dcbb3', 'food', 'food-season-basics-salt', '{"zh": "盐", "en": "Salt"}'::jsonb, 'salt', 0, null, false),
  ('e8ba3b8a-c2b2-54ef-8b9b-ce49679d274f', '29dbdee2-560c-585f-98f1-1bb0538dcbb3', 'food', 'food-season-basics-brewed-soy-sauce', '{"zh": "酿造酱油", "en": "Brewed soy sauce"}'::jsonb, 'soySauce', 1, null, false),
  ('d0cdb121-d160-5b99-89c1-684648e126c5', '29dbdee2-560c-585f-98f1-1bb0538dcbb3', 'food', 'food-season-basics-vinegar', '{"zh": "醋", "en": "Vinegar"}'::jsonb, 'vinegar', 2, null, false),
  ('cf712bc7-4f0b-55de-9f9f-70f5a6b490da', '29dbdee2-560c-585f-98f1-1bb0538dcbb3', 'food', 'food-season-basics-cooking-wine', '{"zh": "料酒", "en": "Cooking wine"}'::jsonb, 'cookingWine', 3, null, false),
  ('6e88403a-c2c5-513c-9ef6-b49bd5c0da72', '29dbdee2-560c-585f-98f1-1bb0538dcbb3', 'food', 'food-season-basics-sugar-free-sweetener', '{"zh": "代糖 / 无糖糖浆", "en": "Sugar-free sweetener"}'::jsonb, 'sweetener', 4, null, false),
  ('c87683e9-b459-5e77-9a4d-9c4ca204a0de', '87d6632b-bb1a-5895-a840-068ab7f04022', 'food', 'food-season-spices', '{"zh": "辛香料", "en": "Spices"}'::jsonb, 'blackPepper', 1, null, false),
  ('9b0a9234-fbfc-544b-b2b2-39ad31bc6451', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-pepper', '{"zh": "胡椒", "en": "Pepper"}'::jsonb, 'blackPepper', 0, null, false),
  ('21cef092-1192-5cd5-8977-14739f808014', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-chili-flakes', '{"zh": "辣椒粉", "en": "Chili flakes"}'::jsonb, 'chiliFlakes', 1, null, false),
  ('d5d778d9-ce40-5546-a319-c227544542c6', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-cumin', '{"zh": "孜然", "en": "Cumin"}'::jsonb, 'cumin', 2, null, false),
  ('b497b629-33d8-5d6e-b37d-d6c21a0876b3', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-paprika', '{"zh": "红椒粉", "en": "Paprika"}'::jsonb, 'paprika', 3, null, false),
  ('8dd34ed5-00cd-5b37-90c5-ef7b7c200a80', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-turmeric', '{"zh": "姜黄", "en": "Turmeric"}'::jsonb, 'turmeric', 4, null, false),
  ('ee63aab8-2dab-591b-807c-dfddb4a3acf5', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-ginger', '{"zh": "姜", "en": "Ginger"}'::jsonb, 'ginger', 5, null, false),
  ('d4a9410f-38cd-5dea-8988-7faf784d7d33', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-cinnamon', '{"zh": "肉桂", "en": "Cinnamon"}'::jsonb, 'cinnamon', 6, null, false),
  ('45f91fe9-fb11-5866-b2c8-974229397b46', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-curry-powder', '{"zh": "咖喱粉", "en": "Curry powder"}'::jsonb, 'curry', 7, null, false),
  ('a5e681c3-2f30-52c4-995e-87549b54ac1c', 'c87683e9-b459-5e77-9a4d-9c4ca204a0de', 'food', 'food-season-spices-garlic', '{"zh": "蒜", "en": "Garlic"}'::jsonb, 'garlic', 8, null, false),
  ('0535cd16-7e1f-5d14-9090-7aa71c860ccf', '87d6632b-bb1a-5895-a840-068ab7f04022', 'food', 'food-season-herbs', '{"zh": "香草", "en": "Herbs"}'::jsonb, 'basil', 2, null, false),
  ('98434d31-511d-532b-8cb4-4c6b9182185a', '0535cd16-7e1f-5d14-9090-7aa71c860ccf', 'food', 'food-season-herbs-basil', '{"zh": "罗勒", "en": "Basil"}'::jsonb, 'basil', 0, null, false),
  ('c878e39e-8c75-59b2-9bfa-50211e40a502', '0535cd16-7e1f-5d14-9090-7aa71c860ccf', 'food', 'food-season-herbs-cilantro', '{"zh": "香菜", "en": "Cilantro"}'::jsonb, 'cilantro', 1, null, false),
  ('dbcaaf1f-9e4f-5537-84c1-677f17728ab4', '0535cd16-7e1f-5d14-9090-7aa71c860ccf', 'food', 'food-season-herbs-parsley', '{"zh": "欧芹", "en": "Parsley"}'::jsonb, 'parsley', 2, null, false),
  ('dc475eac-f346-5f98-8ff0-9b709490f8e9', '0535cd16-7e1f-5d14-9090-7aa71c860ccf', 'food', 'food-season-herbs-rosemary', '{"zh": "迷迭香", "en": "Rosemary"}'::jsonb, 'rosemary', 3, null, false),
  ('80c1e4d0-9b7f-5ec8-abe0-7bb24e3127c2', '0535cd16-7e1f-5d14-9090-7aa71c860ccf', 'food', 'food-season-herbs-oregano', '{"zh": "牛至", "en": "Oregano"}'::jsonb, 'oregano', 4, null, false),
  ('5bc456d4-ee5a-58b0-980c-16b6541dab80', null, 'tools', 'tools', '{"zh": "用品", "en": "Kitchen"}'::jsonb, 'fryingPan,chefKnife,riceCooker', 1, null, false),
  ('f733efab-20ca-5d62-bc6f-191e75133d03', '5bc456d4-ee5a-58b0-980c-16b6541dab80', 'tools', 'tools-knife', '{"zh": "刀具砧板", "en": "Knives & boards"}'::jsonb, 'chefKnife,cuttingBoard', 0, null, false),
  ('dd866040-ff28-502c-9bc2-7947d6d62842', 'f733efab-20ca-5d62-bc6f-191e75133d03', 'tools', 'tools-knife-chef-s-knife', '{"zh": "菜刀", "en": "Chef’s knife"}'::jsonb, 'chefKnife', 0, null, false),
  ('4d094b2c-b27b-502b-80f2-e868360ba4a5', 'f733efab-20ca-5d62-bc6f-191e75133d03', 'tools', 'tools-knife-paring-knife', '{"zh": "水果刀", "en": "Paring knife"}'::jsonb, 'paringKnife', 1, null, false),
  ('869b0dcf-2472-5ab9-b00a-ca2509046a78', 'f733efab-20ca-5d62-bc6f-191e75133d03', 'tools', 'tools-knife-peeler', '{"zh": "削皮刀", "en": "Peeler"}'::jsonb, 'peeler', 2, null, false),
  ('6d4c551b-3cd7-5f4d-b220-06271b97ff90', 'f733efab-20ca-5d62-bc6f-191e75133d03', 'tools', 'tools-knife-cutting-board', '{"zh": "砧板", "en": "Cutting board"}'::jsonb, 'cuttingBoard', 3, null, false),
  ('4648dfd4-4d22-555c-912f-bf9109c5b8c1', '5bc456d4-ee5a-58b0-980c-16b6541dab80', 'tools', 'tools-pans', '{"zh": "锅具", "en": "Pots & pans"}'::jsonb, 'fryingPan,stockpot,dutchOven', 1, null, false),
  ('025c344b-7b84-5d06-810b-0e95c9e040d9', '4648dfd4-4d22-555c-912f-bf9109c5b8c1', 'tools', 'tools-pans-frying-pan', '{"zh": "平底锅", "en": "Frying pan"}'::jsonb, 'fryingPan', 0, null, false),
  ('aca9d0ed-49a5-5a2c-9e67-51eeca360b2c', '4648dfd4-4d22-555c-912f-bf9109c5b8c1', 'tools', 'tools-pans-wok', '{"zh": "炒锅", "en": "Wok"}'::jsonb, 'wok', 1, null, false),
  ('b9656079-1449-5ebd-9b11-75c938f55704', '4648dfd4-4d22-555c-912f-bf9109c5b8c1', 'tools', 'tools-pans-stockpot', '{"zh": "汤锅", "en": "Stockpot"}'::jsonb, 'stockpot', 2, null, false),
  ('5176d1f9-7954-5856-89ad-d64ce96ee415', '4648dfd4-4d22-555c-912f-bf9109c5b8c1', 'tools', 'tools-pans-dutch-oven', '{"zh": "珐琅锅", "en": "Dutch oven"}'::jsonb, 'dutchOven', 3, null, false),
  ('d34a3776-91cb-5241-a6da-5161e35f0f9d', '5bc456d4-ee5a-58b0-980c-16b6541dab80', 'tools', 'tools-appliance', '{"zh": "小家电", "en": "Small appliances"}'::jsonb, 'riceCooker,airFryer,blender', 2, null, false),
  ('000acd53-23e5-56ab-95df-d49ba9873e2a', 'd34a3776-91cb-5241-a6da-5161e35f0f9d', 'tools', 'tools-appliance-rice-cooker', '{"zh": "电饭锅", "en": "Rice cooker"}'::jsonb, 'riceCooker', 0, null, false),
  ('de03e7c5-5965-5c56-8c01-57d6f22a9f8a', 'd34a3776-91cb-5241-a6da-5161e35f0f9d', 'tools', 'tools-appliance-air-fryer', '{"zh": "空气炸锅", "en": "Air fryer"}'::jsonb, 'airFryer', 1, null, false),
  ('9f0d1039-98c2-5f1f-af8f-e1e3a42867bb', 'd34a3776-91cb-5241-a6da-5161e35f0f9d', 'tools', 'tools-appliance-blender', '{"zh": "搅拌机", "en": "Blender"}'::jsonb, 'blender', 2, null, false),
  ('262ec4b8-571f-5896-a0d0-f15b6626dfbe', 'd34a3776-91cb-5241-a6da-5161e35f0f9d', 'tools', 'tools-appliance-oven', '{"zh": "烤箱", "en": "Oven"}'::jsonb, 'oven', 3, null, false),
  ('72a63dda-0a6f-5b34-ab90-ab87f0634231', '5bc456d4-ee5a-58b0-980c-16b6541dab80', 'tools', 'tools-storage', '{"zh": "收纳", "en": "Storage"}'::jsonb, 'glassBox,lunchBox', 3, null, false),
  ('922ef1de-1226-5c9a-afbd-ab56029b3065', '72a63dda-0a6f-5b34-ab90-ab87f0634231', 'tools', 'tools-storage-glass-containers', '{"zh": "玻璃保鲜盒", "en": "Glass containers"}'::jsonb, 'glassBox', 0, null, false),
  ('368f406b-5a1f-56f1-b8e0-ac291afb8eb7', '72a63dda-0a6f-5b34-ab90-ab87f0634231', 'tools', 'tools-storage-lunch-box', '{"zh": "便当盒", "en": "Lunch box"}'::jsonb, 'lunchBox', 1, null, false),
  ('e3950273-6d1d-5adb-931c-b763be45b823', '72a63dda-0a6f-5b34-ab90-ab87f0634231', 'tools', 'tools-storage-storage-jars', '{"zh": "密封罐", "en": "Storage jars"}'::jsonb, 'storageJar', 2, null, false),
  ('492d31e3-d2be-5258-933d-8322a24ff6b4', '5bc456d4-ee5a-58b0-980c-16b6541dab80', 'tools', 'tools-clean', '{"zh": "清洁", "en": "Cleaning"}'::jsonb, 'dishSoap,sponge', 4, null, false),
  ('a9bce576-1e11-5389-beb4-61aefecd720c', '492d31e3-d2be-5258-933d-8322a24ff6b4', 'tools', 'tools-clean-dish-soap', '{"zh": "洗洁精", "en": "Dish soap"}'::jsonb, 'dishSoap', 0, null, false),
  ('206114e8-7fe5-5ad9-93b6-372652e6b5d1', '492d31e3-d2be-5258-933d-8322a24ff6b4', 'tools', 'tools-clean-sponge', '{"zh": "海绵", "en": "Sponge"}'::jsonb, 'sponge', 1, null, false),
  ('3be8a630-9dbd-5df1-8f2d-e8878524cf65', '492d31e3-d2be-5258-933d-8322a24ff6b4', 'tools', 'tools-clean-cloth', '{"zh": "抹布", "en": "Cloth"}'::jsonb, 'cloth', 2, null, false),
  ('ed626e87-8dca-507a-83cd-0ec40354cdec', null, 'beauty', 'beauty', '{"zh": "美妆", "en": "Beauty"}'::jsonb, 'lipstick,cream,serum', 2, null, true)
on conflict (slug) do nothing;

-- 叶子自动关联同名的食材（食材库里英文名一样的）
update public.ranking_nodes n set ingredient_id = i.id
from public.ingredients i
where n.ingredient_id is null
  and not exists (select 1 from public.ranking_nodes c where c.parent_id = n.id)
  and i.name_key = lower(n.name ->> 'en');
