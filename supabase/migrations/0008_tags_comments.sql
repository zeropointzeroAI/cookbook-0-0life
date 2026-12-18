-- 标签（#早餐 #素食 …）+ 评论（可带图片、可点赞）

-- ① 标签清单：管理员维护，三语名称
create table if not exists public.tags (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  kind       text not null default 'other' check (kind in ('meal', 'diet', 'other')),
  name       jsonb not null default '{}'::jsonb,
  position   integer not null default 0,
  is_hidden  boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.tags enable row level security;
drop policy if exists tags_read on public.tags;
drop policy if exists tags_admin on public.tags;
create policy tags_read  on public.tags for select using (not is_hidden or public.is_admin());
create policy tags_admin on public.tags for all using (public.is_admin()) with check (public.is_admin());
grant select on public.tags to anon, authenticated;
grant insert, update, delete on public.tags to authenticated;

-- ② 菜谱 ↔ 标签：作者本人或管理员可改
create table if not exists public.item_tags (
  item_id uuid not null references public.items (id) on delete cascade,
  tag_id  uuid not null references public.tags (id) on delete cascade,
  primary key (item_id, tag_id)
);
alter table public.item_tags enable row level security;
drop policy if exists item_tags_read on public.item_tags;
drop policy if exists item_tags_write on public.item_tags;
create policy item_tags_read  on public.item_tags for select using (exists (select 1 from public.items i where i.id = item_id));
create policy item_tags_write on public.item_tags for all
  using (exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin())));
grant select on public.item_tags to anon, authenticated;
grant insert, update, delete on public.item_tags to authenticated;

insert into public.tags (slug, kind, position, name) values
  ('breakfast',    'meal',  1, '{"zh":"早餐","en":"Breakfast","ko":"아침"}'),
  ('main',         'meal',  2, '{"zh":"正餐","en":"Main","ko":"식사"}'),
  ('snack',        'meal',  3, '{"zh":"点心","en":"Snack","ko":"간식"}'),
  ('drink',        'meal',  4, '{"zh":"饮品","en":"Drink","ko":"음료"}'),
  ('no-sugar',     'diet', 10, '{"zh":"0糖0添加","en":"0 Sugar & 0 Processing","ko":"0설탕 0첨가"}'),
  ('vegetarian',   'diet', 11, '{"zh":"素食","en":"Vegetarian","ko":"채식"}'),
  ('vegan',        'diet', 12, '{"zh":"纯素","en":"Vegan","ko":"비건"}'),
  ('egg-free',     'diet', 13, '{"zh":"无蛋","en":"Egg-Free","ko":"달걀 없음"}'),
  ('dairy-free',   'diet', 14, '{"zh":"无奶","en":"Dairy-Free","ko":"유제품 없음"}'),
  ('gluten-free',  'diet', 15, '{"zh":"无麸质","en":"Gluten-Free","ko":"글루텐 프리"}'),
  ('nut-free',     'diet', 16, '{"zh":"无坚果","en":"Nut-Free","ko":"견과류 없음"}'),
  ('high-protein', 'other', 20, '{"zh":"高蛋白","en":"High Protein","ko":"고단백"}'),
  ('make-ahead',   'other', 21, '{"zh":"可提前做","en":"Make-Ahead","ko":"미리 만들기"}')
on conflict (slug) do nothing;

-- 已经在「0糖0添加」分类里的菜谱，同步打上 #0糖0添加
insert into public.item_tags (item_id, tag_id)
select ic.item_id, t.id from public.item_categories ic
join public.categories c on c.id = ic.category_id and c.slug = 'no-sugar'
join public.tags t on t.slug = 'no-sugar'
on conflict do nothing;

-- ③ 评论：登录后可发，马上显示；本人可改/删，管理员可删
create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  item_id    uuid not null references public.items (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null default '' check (char_length(body) <= 2000),
  images     jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (char_length(body) > 0 or jsonb_array_length(images) > 0),
  check (jsonb_array_length(images) <= 4)
);
create index if not exists comments_item_idx on public.comments (item_id, created_at desc);
alter table public.comments enable row level security;
drop policy if exists comments_read on public.comments;
drop policy if exists comments_insert on public.comments;
drop policy if exists comments_update on public.comments;
drop policy if exists comments_delete on public.comments;
create policy comments_read   on public.comments for select using (exists (select 1 from public.items i where i.id = item_id));
create policy comments_insert on public.comments for insert to authenticated with check (user_id = auth.uid());
create policy comments_update on public.comments for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy comments_delete on public.comments for delete to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.comments to anon, authenticated;
grant insert, update, delete on public.comments to authenticated;

-- ④ 点赞：每人每条评论一次
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_likes enable row level security;
drop policy if exists likes_read on public.comment_likes;
drop policy if exists likes_insert on public.comment_likes;
drop policy if exists likes_delete on public.comment_likes;
create policy likes_read   on public.comment_likes for select using (true);
create policy likes_insert on public.comment_likes for insert to authenticated with check (user_id = auth.uid());
create policy likes_delete on public.comment_likes for delete to authenticated using (user_id = auth.uid());
grant select on public.comment_likes to anon, authenticated;
grant insert, delete on public.comment_likes to authenticated;
