-- =====================================================================
-- 0.0_Cook  —  「联系我们」留言
-- 任何人都能提交留言；只有管理员能看、标记、删除
-- 用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可重复运行）
-- =====================================================================

create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  email      text not null check (char_length(email) between 3 and 200 and email like '%_@_%'),
  topic      text not null default 'other' check (topic in ('partner', 'feedback', 'other')),
  message    text not null check (char_length(message) between 1 and 4000),
  lang       text,
  page       text,
  handled    boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
drop policy if exists contact_insert on public.contact_messages;
drop policy if exists contact_admin on public.contact_messages;
create policy contact_insert on public.contact_messages for insert to anon, authenticated with check (handled = false);
create policy contact_admin  on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
