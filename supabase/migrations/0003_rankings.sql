-- =====================================================================
-- Cook Book · 0.0LIFE  —  产品排行榜
-- 人工排序为主：管理员建榜单、改名、隐藏、挑产品、调整名次
-- 每个榜单归属一个大品类（产品分类：常备食材 / 耐用厨具 / 居家清洁 …）
-- 用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可重复运行）
-- =====================================================================

create table if not exists public.rankings (
  id          uuid primary key default gen_random_uuid(),
  title       jsonb not null default '{}'::jsonb,        -- {"zh": "最营养", "en": "...", "ko": "..."}
  blurb       jsonb not null default '{}'::jsonb,        -- 一句话说明（可空）
  category_id uuid references public.categories (id) on delete set null,   -- 大品类
  position    integer not null default 0,
  is_hidden   boolean not null default false,
  max_items   integer not null default 8 check (max_items between 1 and 20),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.ranking_items (
  ranking_id uuid not null references public.rankings (id) on delete cascade,
  product_id uuid not null references public.items (id) on delete cascade,
  rank       integer not null,                           -- 1 = No.1
  note       jsonb not null default '{}'::jsonb,          -- 上榜理由（可空）
  primary key (ranking_id, product_id)
);
create index if not exists ranking_items_order on public.ranking_items (ranking_id, rank);

drop trigger if exists rankings_touch on public.rankings;
create trigger rankings_touch before update on public.rankings
  for each row execute function public.touch_updated_at();

alter table public.rankings      enable row level security;
alter table public.ranking_items enable row level security;

drop policy if exists rankings_read on public.rankings;
drop policy if exists rankings_write on public.rankings;
drop policy if exists ranking_items_read on public.ranking_items;
drop policy if exists ranking_items_write on public.ranking_items;

-- 隐藏的榜单只有管理员看得到
create policy rankings_read  on public.rankings for select using (not is_hidden or public.is_admin());
create policy rankings_write on public.rankings for all using (public.is_admin()) with check (public.is_admin());
create policy ranking_items_read  on public.ranking_items for select using (exists (select 1 from public.rankings r where r.id = ranking_id));
create policy ranking_items_write on public.ranking_items for all using (public.is_admin()) with check (public.is_admin());

grant select on public.rankings, public.ranking_items to anon, authenticated;
grant insert, update, delete on public.rankings, public.ranking_items to authenticated;

-- 第一批两个榜单；先按现有评分放入产品，管理员再手动调整名次
do $$
declare
  r_nutri uuid; r_handy uuid;
  c_pantry uuid := (select id from public.categories where type = 'product' and slug = 'pantry');
  c_kitchen uuid := (select id from public.categories where type = 'product' and slug = 'kitchenware');
begin
  if exists (select 1 from public.rankings) then return; end if;

  insert into public.rankings (title, category_id, position)
  values ('{"zh":"最营养","en":"Most Nutritious","ko":"영양 만점"}', c_pantry, 1) returning id into r_nutri;
  insert into public.rankings (title, category_id, position)
  values ('{"zh":"最实用","en":"Most Practical","ko":"가장 실용적인"}', c_kitchen, 2) returning id into r_handy;

  insert into public.ranking_items (ranking_id, product_id, rank)
  select r_nutri, i.id, row_number() over (order by d.rating desc nulls last, i.created_at)
  from public.items i
  join public.product_details d on d.item_id = i.id
  join public.item_categories ic on ic.item_id = i.id and ic.category_id = c_pantry
  where i.type = 'product' and i.status = 'published'
  order by d.rating desc nulls last limit 8;

  insert into public.ranking_items (ranking_id, product_id, rank)
  select r_handy, i.id, row_number() over (order by d.rating desc nulls last, i.created_at)
  from public.items i
  join public.product_details d on d.item_id = i.id
  join public.item_categories ic on ic.item_id = i.id and ic.category_id = c_kitchen
  where i.type = 'product' and i.status = 'published'
  order by d.rating desc nulls last limit 8;
end $$;
