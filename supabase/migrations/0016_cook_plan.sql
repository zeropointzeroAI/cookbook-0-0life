-- 0016 My Cook Plan：每个人自己的一周做菜计划（早餐 / 正餐 / 点心），只有本人能看能改
create table if not exists public.plan_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  day        date not null,
  slot       text not null check (slot in ('breakfast', 'main', 'snack')),
  item_id    uuid not null references public.items (id) on delete cascade,
  servings   int  not null default 2 check (servings between 1 and 20),
  position   int  not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists plan_entries_user_day on public.plan_entries (user_id, day);

alter table public.plan_entries enable row level security;
drop policy if exists plan_entries_own on public.plan_entries;
create policy plan_entries_own on public.plan_entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.plan_entries to authenticated;

-- 购物清单里打过勾的（换设备也在）
create table if not exists public.plan_checks (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  key     text not null,
  primary key (user_id, key)
);
alter table public.plan_checks enable row level security;
drop policy if exists plan_checks_own on public.plan_checks;
create policy plan_checks_own on public.plan_checks for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.plan_checks to authenticated;
