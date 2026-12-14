-- =====================================================================
-- Cook Book · 0.0LIFE  —  P1 数据库补充
-- 1) 修复：新项目默认没有给 anon / authenticated 开表权限（RLS 仍然生效）
-- 2) 补齐旧站已有的功能：产品字段、食材库、食材-商品排行、菜谱关联商品
-- 用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可重复运行）
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 表权限（真正的访问控制由 RLS 决定）
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant insert, update, delete on tables to authenticated;

-- ---------------------------------------------------------------------
-- 2. 内容表补充字段
-- ---------------------------------------------------------------------
alter table public.items add column if not exists legacy_id text unique;     -- 旧站 id，方便迁移和对照
alter table public.items add column if not exists byline jsonb;              -- 作者署名（作者还没在新站注册时显示用）

alter table public.product_details add column if not exists brand  text;
alter table public.product_details add column if not exists rating numeric(2, 1) check (rating between 0 and 5);
alter table public.product_details add column if not exists specs  jsonb not null default '{}'::jsonb;

-- 菜谱 ↔ 商品（旧站 recipe_products：本菜谱用到 / 推荐的食材和厨具）
create table if not exists public.item_links (
  from_item uuid not null references public.items (id) on delete cascade,
  to_item   uuid not null references public.items (id) on delete cascade,
  role      text not null default 'ingredient' check (role in ('ingredient', 'kitchenware', 'related')),
  note      text,
  position  integer not null default 0,
  primary key (from_item, to_item)
);

-- ---------------------------------------------------------------------
-- 3. 食材库（旧站 ingredients / ingredient_groups / ingredient_products）
-- ---------------------------------------------------------------------
create table if not exists public.ingredient_groups (
  id       uuid primary key default gen_random_uuid(),
  name     jsonb not null default '{}'::jsonb,
  position integer not null default 0
);

create table if not exists public.ingredients (
  id          uuid primary key default gen_random_uuid(),
  name_key    text not null unique,                      -- 小写英文名，用来匹配菜谱里的食材行
  name        jsonb not null default '{}'::jsonb,        -- {"en": "...", "zh": "...", "ko": "..."}
  description text,
  image_url   text,
  group_id    uuid references public.ingredient_groups (id) on delete set null,
  merged_into uuid references public.ingredients (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.ingredient_products (
  ingredient_id uuid not null references public.ingredients (id) on delete cascade,
  product_id    uuid not null references public.items (id) on delete cascade,
  position      integer not null default 0,
  package_grams numeric,              -- 用来算每 100g 价格
  sales_count   integer not null default 0,
  created_at    timestamptz not null default now(),
  primary key (ingredient_id, product_id)
);

-- 给一组菜谱食材行，返回每行对应的食材（用于食材下划线链接）
create or replace function public.ingredient_links(_lines text[])
returns table (idx integer, id uuid)
language sql stable security definer set search_path = '' as $$
  select l.idx::integer, m.id
  from unnest(_lines) with ordinality as l(line, idx)
  cross join lateral (
    select coalesce(i.merged_into, i.id) as id
    from public.ingredients i
    where length(i.name_key) >= 2
      and lower(l.line) ~ ('(^|[^a-z])' || regexp_replace(i.name_key, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '([^a-z]|$)')
    order by length(i.name_key) desc
    limit 1
  ) m;
$$;

-- ---------------------------------------------------------------------
-- 4. RLS
-- ---------------------------------------------------------------------
alter table public.item_links          enable row level security;
alter table public.ingredient_groups   enable row level security;
alter table public.ingredients         enable row level security;
alter table public.ingredient_products enable row level security;

drop policy if exists item_links_read on public.item_links;
drop policy if exists item_links_write on public.item_links;
drop policy if exists ingredient_groups_read on public.ingredient_groups;
drop policy if exists ingredient_groups_write on public.ingredient_groups;
drop policy if exists ingredients_read on public.ingredients;
drop policy if exists ingredients_write on public.ingredients;
drop policy if exists ingredient_products_read on public.ingredient_products;
drop policy if exists ingredient_products_write on public.ingredient_products;

create policy item_links_read on public.item_links for select using (
  exists (select 1 from public.items i where i.id = from_item)
);
create policy item_links_write on public.item_links for all
  using (exists (select 1 from public.items i where i.id = from_item and (i.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.items i where i.id = from_item and (i.author_id = auth.uid() or public.is_admin())));

create policy ingredient_groups_read  on public.ingredient_groups for select using (true);
create policy ingredient_groups_write on public.ingredient_groups for all using (public.is_admin()) with check (public.is_admin());
create policy ingredients_read  on public.ingredients for select using (true);
create policy ingredients_write on public.ingredients for all using (public.is_admin()) with check (public.is_admin());
create policy ingredient_products_read  on public.ingredient_products for select using (true);
create policy ingredient_products_write on public.ingredient_products for all using (public.is_admin()) with check (public.is_admin());

-- 新表也要授权（上面的 grant 只覆盖当时已存在的表）
grant select on public.item_links, public.ingredient_groups, public.ingredients, public.ingredient_products to anon, authenticated;
grant insert, update, delete on public.item_links, public.ingredient_groups, public.ingredients, public.ingredient_products to authenticated;

-- ---------------------------------------------------------------------
-- 5. 分类补充：意式；产品三个清单
-- ---------------------------------------------------------------------
insert into public.categories (type, slug, name, color, sort_order) values
  ('recipe',  'italian',     '{"zh":"意式","en":"Italian","ko":"이탈리안"}', '#9CC5E8', 4),
  ('product', 'pantry',      '{"zh":"常备食材","en":"Pantry Essentials","ko":"기본 식재료"}', null, 1),
  ('product', 'kitchenware', '{"zh":"耐用厨具","en":"Kitchenware That Lasts","ko":"오래 쓰는 주방용품"}', null, 2),
  ('product', 'home-care',   '{"zh":"居家清洁","en":"Home Care","ko":"홈케어"}', null, 3)
on conflict (type, slug) do nothing;

-- 清单的副标题存在 site_settings，管理员以后可以改
insert into public.site_settings (key, value) values ('product_lists', '{
  "pantry":      {"blurb": {"en": "The staples we reach for every week.", "zh": "每周都会用到的常备食材。", "ko": "매주 손이 가는 기본 식재료."}},
  "kitchenware": {"blurb": {"en": "Tools worth buying once.", "zh": "买一次就能用很久的工具。", "ko": "한 번 사면 오래 쓰는 도구."}},
  "home-care":   {"blurb": {"en": "Cleaner, greener daily necessities.", "zh": "更干净、更环保的日用品。", "ko": "더 깨끗하고 친환경적인 생활용품."}}
}')
on conflict (key) do nothing;
