-- 0017 保存的购物清单：从 My Cook Plan 生成，按名字保存，可以打勾、改名、删除；只有本人能看
create table if not exists public.shopping_lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (char_length(name) between 1 and 80),
  from_day   date,
  to_day     date,
  items      jsonb not null default '[]'::jsonb,  -- [{key, id, label, qty, n}]
  checked    text[] not null default '{}',         -- 打过勾的 key
  created_at timestamptz not null default now()
);
create index if not exists shopping_lists_user on public.shopping_lists (user_id, created_at desc);
alter table public.shopping_lists enable row level security;
drop policy if exists shopping_lists_own on public.shopping_lists;
create policy shopping_lists_own on public.shopping_lists for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.shopping_lists to authenticated;
