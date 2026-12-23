-- 菜谱里出现的新食材：保存菜谱时自动建进食材表，标成「待整理」（review = true）
-- 管理员在「管理后台 → 待整理 → 新食材」里检查，加进食材库或删除
alter table public.ingredients add column if not exists review boolean not null default false;
alter table public.ingredients add column if not exists source_item uuid references public.items (id) on delete set null;
alter table public.ingredients add column if not exists created_at timestamptz not null default now();

-- 登录用户保存菜谱时调用：名字（任何一种语言）或别名已经有的就跳过，没有的才新建
create or replace function public.add_recipe_ingredients(_items jsonb, _item uuid default null)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  x jsonb; k text; n jsonb; added int := 0;
begin
  if auth.uid() is null then return 0; end if;
  for x in select * from jsonb_array_elements(coalesce(_items, '[]'::jsonb)) limit 40 loop
    k := lower(trim(x ->> 'key'));
    n := coalesce(x -> 'name', '{}'::jsonb);
    continue when k is null or k = '';
    continue when exists (
      select 1 from public.ingredients i
      where lower(i.name_key) = k
         or lower(coalesce(i.name ->> 'en', '')) = k
         or (coalesce(n ->> 'zh', '') <> '' and i.name ->> 'zh' = n ->> 'zh')
         or (coalesce(n ->> 'ko', '') <> '' and i.name ->> 'ko' = n ->> 'ko')
         or k = any (select lower(a) from unnest(coalesce(i.aliases, '{}')) a)
         or (coalesce(n ->> 'zh', '') <> '' and (n ->> 'zh') = any (coalesce(i.aliases, '{}')))
    );
    insert into public.ingredients (name_key, name, review, source_item)
    values (k, jsonb_strip_nulls(jsonb_build_object('zh', nullif(n ->> 'zh', ''), 'en', nullif(n ->> 'en', ''), 'ko', nullif(n ->> 'ko', ''))), true, _item)
    on conflict (name_key) do nothing;
    if found then added := added + 1; end if;
  end loop;
  return added;
end $$;
grant execute on function public.add_recipe_ingredients(jsonb, uuid) to authenticated;

notify pgrst, 'reload schema';

-- 已经在食材表里、但食材库还没有页面的食材（不像整句话的那些），也先放进「新食材」让管理员检查一次
update public.ingredients i set review = true
where i.merged_into is null and not i.review
  and not exists (select 1 from public.ranking_nodes n where n.ingredient_id = i.id)
  and i.name_key !~ '[0-9:：/／（(]'
  and length(i.name_key) <= 40;
