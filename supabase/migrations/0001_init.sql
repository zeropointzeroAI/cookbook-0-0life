-- =====================================================================
-- Cook Book · 0.0LIFE  —  P0 数据库初始化
-- 用法：Supabase 后台 → SQL Editor → New query → 粘贴整个文件 → Run
-- 可以重复运行（已存在的对象会跳过或被替换）。
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 0. 通用：updated_at 自动更新
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. 用户资料与角色
-- ---------------------------------------------------------------------
-- 资料表对所有人可见，所以这里不放邮箱；邮箱只在 auth.users 里，只有管理员通过函数能看到。
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  bio          text,
  locale       text not null default 'zh' check (locale in ('zh', 'en', 'ko')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

do $$ begin
  create type public.app_role as enum ('admin', 'super_admin');
exception when duplicate_object then null; end $$;

create table if not exists public.user_roles (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       public.app_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- 超级管理员：写死邮箱，且必须是已验证的邮箱（Google 登录或点过魔法链接）
create or replace function public.is_super_admin(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = uid
      and lower(u.email) = '0.0zeropointlife@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_super_admin(uid)
      or exists (select 1 from public.user_roles r where r.user_id = uid and r.role = 'admin');
$$;

create or replace function public.my_roles()
returns table (is_admin boolean, is_super boolean)
language sql stable security definer set search_path = '' as $$
  select public.is_admin(auth.uid()), public.is_super_admin(auth.uid());
$$;

-- 新用户注册时自动建资料
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 管理员看成员列表（含邮箱）
create or replace function public.admin_list_members()
returns table (id uuid, email text, display_name text, avatar_url text, is_admin boolean, is_super boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'only admins can list members' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.display_name, p.avatar_url,
           public.is_admin(p.id), public.is_super_admin(p.id), p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by public.is_super_admin(p.id) desc, public.is_admin(p.id) desc, p.created_at;
end $$;

-- 只有超级管理员能任命 / 撤销管理员
create or replace function public.grant_admin(target_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if not public.is_super_admin() then
    raise exception 'only the super admin can grant admin' using errcode = '42501';
  end if;
  select u.id into target from auth.users u where lower(u.email) = lower(trim(target_email));
  if target is null then
    raise exception 'no user with that email has signed in yet';
  end if;
  insert into public.user_roles (user_id, role, granted_by)
  values (target, 'admin', auth.uid())
  on conflict do nothing;
end $$;

create or replace function public.revoke_admin(target_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_super_admin() then
    raise exception 'only the super admin can revoke admin' using errcode = '42501';
  end if;
  delete from public.user_roles where user_id = target_user and role = 'admin';
end $$;

-- 这三个函数只给登录用户调用（函数内部还会再检查角色）
revoke execute on function public.admin_list_members() from public, anon;
revoke execute on function public.grant_admin(text) from public, anon;
revoke execute on function public.revoke_admin(uuid) from public, anon;
grant execute on function public.admin_list_members() to authenticated;
grant execute on function public.grant_admin(text) to authenticated;
grant execute on function public.revoke_admin(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2. 内容（菜谱 / 产品 / 美妆共用）
-- ---------------------------------------------------------------------
do $$ begin
  create type public.item_type as enum ('recipe', 'product', 'beauty');
exception when duplicate_object then null; end $$;

-- 三语文字字段统一用 jsonb：{"zh": "...", "en": "...", "ko": "..."}
create table if not exists public.items (
  id           uuid primary key default gen_random_uuid(),
  type         public.item_type not null,
  author_id    uuid references public.profiles (id) on delete set null default auth.uid(),
  slug         text unique,
  title        jsonb not null default '{}'::jsonb,
  summary      jsonb not null default '{}'::jsonb,
  cover_url    text,
  source_lang  text not null default 'zh' check (source_lang in ('zh', 'en', 'ko')),
  status       text not null default 'draft' check (status in ('draft', 'published')),
  visibility   text not null default 'public' check (visibility in ('public', 'followers', 'link')),
  featured     boolean not null default false,
  sort_order   integer not null default 0,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists items_feed_idx on public.items (type, status, published_at desc);
create index if not exists items_author_idx on public.items (author_id);

-- 普通成员不能自己设精选、不能冒充别人；发布时间自动填
create or replace function public.items_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.featured := false;
      new.author_id := auth.uid();
    else
      new.featured := old.featured;
      new.author_id := old.author_id;
    end if;
  end if;
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists items_guard on public.items;
create trigger items_guard before insert or update on public.items
  for each row execute function public.items_guard();

create table if not exists public.recipe_details (
  item_id     uuid primary key references public.items (id) on delete cascade,
  minutes     integer check (minutes >= 0),
  difficulty  text check (difficulty in ('easy', 'medium', 'hard')),
  servings    integer check (servings > 0),
  cuisine     text,                                  -- mexican / korean / chinese ...
  ingredients jsonb not null default '[]'::jsonb,    -- [{amount, unit, name:{zh,en,ko}, note:{...}, group}]
  steps       jsonb not null default '[]'::jsonb,    -- [{text:{zh,en,ko}, image_url}]
  kitchenware jsonb not null default '[]'::jsonb,
  pdf_url     text
);

create table if not exists public.product_details (
  item_id       uuid primary key references public.items (id) on delete cascade,
  price         numeric(12, 2),
  currency      text default 'KRW',
  platform      text,                                -- coupang / amazon / ...
  affiliate_url text,
  merchant_id   uuid                                 -- 商家入驻后启用
);

create table if not exists public.beauty_details (   -- 预留：P4 定义字段
  item_id uuid primary key references public.items (id) on delete cascade,
  attrs   jsonb not null default '{}'::jsonb
);

-- 分类（全站，由管理员维护）
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  type       public.item_type not null,
  slug       text not null,
  name       jsonb not null default '{}'::jsonb,
  color      text,
  sort_order integer not null default 0,
  unique (type, slug)
);

create table if not exists public.item_categories (
  item_id     uuid references public.items (id) on delete cascade,
  category_id uuid references public.categories (id) on delete cascade,
  primary key (item_id, category_id)
);

-- ---------------------------------------------------------------------
-- 3. 个人菜谱夹（拖拽书架）
-- ---------------------------------------------------------------------
create table if not exists public.shelves (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  name       text not null,
  color      text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.shelf_items (
  shelf_id uuid references public.shelves (id) on delete cascade,
  item_id  uuid references public.items (id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (shelf_id, item_id)
);

-- 桌面上的摆放（散落/整齐、每张卡的位置），每人一行
create table if not exists public.shelf_state (
  user_id    uuid primary key references public.profiles (id) on delete cascade default auth.uid(),
  mode       text not null default 'scatter' check (mode in ('scatter', 'grid')),
  positions  jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. 首页与站点设置
-- ---------------------------------------------------------------------
create table if not exists public.hero_slides (
  id            uuid primary key default gen_random_uuid(),
  image_url     text not null,
  eyebrow       jsonb not null default '{}'::jsonb,
  title         jsonb not null default '{}'::jsonb,
  subtitle      jsonb not null default '{}'::jsonb,
  primary_cta   jsonb,                               -- {"label": {...}, "href": "/recipes/new"}
  secondary_cta jsonb,
  sort_order    integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
drop trigger if exists hero_touch on public.hero_slides;
create trigger hero_touch before update on public.hero_slides
  for each row execute function public.touch_updated_at();

create table if not exists public.site_settings (
  key   text primary key,
  value jsonb not null
);

-- ---------------------------------------------------------------------
-- 5. 互动：收藏、评分
-- ---------------------------------------------------------------------
create table if not exists public.bookmarks (
  user_id    uuid references public.profiles (id) on delete cascade default auth.uid(),
  item_id    uuid references public.items (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists public.ratings (
  user_id    uuid references public.profiles (id) on delete cascade default auth.uid(),
  item_id    uuid references public.items (id) on delete cascade,
  stars      smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ---------------------------------------------------------------------
-- 6. 社交（P2）：关注、分享链接、站内聊天
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower_id  uuid references public.profiles (id) on delete cascade default auth.uid(),
  following_id uuid references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.share_links (
  token      text primary key default encode(gen_random_bytes(12), 'hex'),
  item_id    uuid not null references public.items (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete cascade default auth.uid(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid references public.conversations (id) on delete cascade,
  user_id         uuid references public.profiles (id) on delete cascade,
  last_read_at    timestamptz,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  body            text,
  item_id         uuid references public.items (id) on delete set null,   -- 发送菜谱卡片
  created_at      timestamptz not null default now()
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at);

create or replace function public.is_conversation_member(conv uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversation_members m where m.conversation_id = conv and m.user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- 7. 预留：商家入驻与推荐分佣（启用前先咨询会计师）
-- ---------------------------------------------------------------------
create table if not exists public.merchants (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  contact    jsonb not null default '{}'::jsonb,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.referral_codes (
  code       text primary key default encode(gen_random_bytes(5), 'hex'),
  user_id    uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.commissions (
  id            uuid primary key default gen_random_uuid(),
  referral_code text references public.referral_codes (code) on delete set null,
  item_id       uuid references public.items (id) on delete set null,
  order_ref     text,
  amount        numeric(12, 2),
  currency      text default 'KRW',
  status        text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'void')),
  created_at    timestamptz not null default now()
);

-- =====================================================================
-- 8. 行级权限（RLS）
-- =====================================================================
alter table public.profiles             enable row level security;
alter table public.user_roles           enable row level security;
alter table public.items                enable row level security;
alter table public.recipe_details       enable row level security;
alter table public.product_details      enable row level security;
alter table public.beauty_details       enable row level security;
alter table public.categories           enable row level security;
alter table public.item_categories      enable row level security;
alter table public.shelves              enable row level security;
alter table public.shelf_items          enable row level security;
alter table public.shelf_state          enable row level security;
alter table public.hero_slides          enable row level security;
alter table public.site_settings        enable row level security;
alter table public.bookmarks            enable row level security;
alter table public.ratings              enable row level security;
alter table public.follows              enable row level security;
alter table public.share_links          enable row level security;
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;
alter table public.merchants            enable row level security;
alter table public.referral_codes       enable row level security;
alter table public.commissions          enable row level security;

-- 先清掉旧策略，方便重复运行
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles：所有人可看；本人可改
create policy profiles_read   on public.profiles for select using (true);
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- user_roles：本人和管理员可看；写入只能走 grant_admin / revoke_admin 函数
create policy roles_read on public.user_roles for select using (user_id = auth.uid() or public.is_admin());

-- items：已发布的公开内容所有人可看；关注者可看 followers 内容；作者和管理员看全部
create policy items_read on public.items for select using (
  public.is_admin()
  or author_id = auth.uid()
  or (status = 'published' and visibility = 'public')
  or (status = 'published' and visibility = 'followers'
      and exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = items.author_id))
);
-- 成员只能发菜谱；产品和美妆只有管理员能发
create policy items_insert on public.items for insert with check (
  auth.uid() is not null and (type = 'recipe' or public.is_admin())
);
create policy items_update on public.items for update using (author_id = auth.uid() or public.is_admin());
create policy items_delete on public.items for delete using (author_id = auth.uid() or public.is_admin());

-- 详情表：跟随 items 的可见性；作者或管理员可写（产品只有管理员）
create policy recipe_read  on public.recipe_details for select using (exists (select 1 from public.items i where i.id = item_id));
create policy recipe_write on public.recipe_details for all
  using (exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin())));

create policy product_read  on public.product_details for select using (exists (select 1 from public.items i where i.id = item_id));
create policy product_write on public.product_details for all using (public.is_admin()) with check (public.is_admin());

create policy beauty_read  on public.beauty_details for select using (exists (select 1 from public.items i where i.id = item_id));
create policy beauty_write on public.beauty_details for all using (public.is_admin()) with check (public.is_admin());

-- 分类：所有人可看，管理员可写
create policy categories_read  on public.categories for select using (true);
create policy categories_write on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy item_categories_read  on public.item_categories for select using (exists (select 1 from public.items i where i.id = item_id));
create policy item_categories_write on public.item_categories for all
  using (exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin())));

-- 菜谱夹：只有本人
create policy shelves_own on public.shelves for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy shelf_items_own on public.shelf_items for all
  using (exists (select 1 from public.shelves s where s.id = shelf_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shelves s where s.id = shelf_id and s.owner_id = auth.uid()));
create policy shelf_state_own on public.shelf_state for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 首页 KV：启用的所有人可看；管理员可写
create policy hero_read  on public.hero_slides for select using (is_active or public.is_admin());
create policy hero_write on public.hero_slides for all using (public.is_admin()) with check (public.is_admin());

create policy settings_read  on public.site_settings for select using (true);
create policy settings_write on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- 收藏：只有本人；评分：所有人可看，本人可写
create policy bookmarks_own on public.bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ratings_read  on public.ratings for select using (true);
create policy ratings_write on public.ratings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 关注：所有人可看，本人可关注/取关
create policy follows_read  on public.follows for select using (true);
create policy follows_write on public.follows for insert with check (follower_id = auth.uid());
create policy follows_delete on public.follows for delete using (follower_id = auth.uid());

-- 分享链接：创建者可管理；访客通过 P2 的函数用 token 打开
create policy share_own on public.share_links for all using (created_by = auth.uid()) with check (
  created_by = auth.uid() and exists (select 1 from public.items i where i.id = item_id and (i.author_id = auth.uid() or public.is_admin()))
);

-- 聊天：只有会话成员
create policy conv_read on public.conversations for select using (public.is_conversation_member(id));
create policy conv_members_read on public.conversation_members for select using (public.is_conversation_member(conversation_id));
create policy conv_members_update on public.conversation_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy messages_read on public.messages for select using (public.is_conversation_member(conversation_id));
create policy messages_send on public.messages for insert with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));

-- 预留表：只有管理员；推荐码本人可看
create policy merchants_admin on public.merchants for all using (public.is_admin()) with check (public.is_admin());
create policy referral_own on public.referral_codes for select using (user_id = auth.uid() or public.is_admin());
create policy referral_admin on public.referral_codes for all using (public.is_admin()) with check (public.is_admin());
create policy commissions_read on public.commissions for select using (
  public.is_admin() or exists (select 1 from public.referral_codes r where r.code = referral_code and r.user_id = auth.uid())
);
create policy commissions_admin on public.commissions for all using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- 9. 图片存储：media 桶（公开可读；登录用户只能写自己的文件夹，管理员不限）
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists media_read on storage.objects;
drop policy if exists media_insert on storage.objects;
drop policy if exists media_modify on storage.objects;
drop policy if exists media_delete on storage.objects;

create policy media_read on storage.objects for select using (bucket_id = 'media');
create policy media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);
create policy media_modify on storage.objects for update to authenticated using (
  bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);
create policy media_delete on storage.objects for delete to authenticated using (
  bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

-- =====================================================================
-- 10. 初始数据：菜谱分类 + 首页 KV
-- =====================================================================
insert into public.categories (type, slug, name, color, sort_order) values
  ('recipe', 'chinese', '{"zh":"中式","en":"Chinese","ko":"중식"}', '#D9543F', 1),
  ('recipe', 'korean',  '{"zh":"韩式","en":"Korean","ko":"한식"}',  '#F3F1EB', 2),
  ('recipe', 'mexican', '{"zh":"墨西哥","en":"Mexican","ko":"멕시칸"}', '#F6874B', 3),
  ('recipe', 'western', '{"zh":"西式","en":"Western","ko":"양식"}', '#9CC5E8', 4),
  ('recipe', 'snack',   '{"zh":"小食","en":"Snack","ko":"간식"}',   '#F2D25A', 5),
  ('recipe', 'kid-diy', '{"zh":"亲子 DIY","en":"Kid DIY","ko":"아이와 함께"}', '#B7D98B', 6)
on conflict (type, slug) do nothing;

insert into public.hero_slides (image_url, eyebrow, title, subtitle, primary_cta, secondary_cta, sort_order)
select 'img/hero-quesadilla.jpg',
  '{"zh":"Cook with AI","en":"Cook with AI","ko":"Cook with AI"}',
  '{"zh":"Keep your favorite recipes","en":"Keep your favorite recipes","ko":"Keep your favorite recipes"}',
  '{"zh":"无论在书里还是网上看到的菜谱，都收在一个地方。","en":"Whatever you find in books or online, let’s keep everything in one place.","ko":"책이나 온라인에서 찾은 레시피를 한곳에 모아두세요."}',
  '{"label":{"zh":"添加我的菜谱","en":"Add my recipe","ko":"내 레시피 추가"},"href":"/recipes/new"}',
  '{"label":{"zh":"看看别人的菜谱","en":"View others recipes","ko":"다른 레시피 보기"},"href":"/recipes"}',
  1
where not exists (select 1 from public.hero_slides);

-- 防暂停心跳：GitHub Actions 每天读一次这张表
insert into public.site_settings (key, value) values ('heartbeat', '{"ok": true}')
on conflict (key) do nothing;
