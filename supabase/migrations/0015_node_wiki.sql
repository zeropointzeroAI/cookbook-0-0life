-- 0015 食材页像 Wiki 一样，所有登录用户都能编辑「照片 / 简介 / 怎么用 / 怎么挑 / 怎么保存」
-- 只开放这几个栏位，且只限食材页（没有子分类的叶子节点）；分类结构、商品排行仍然只有管理员能改。
-- 每次编辑都记下修改前后的内容，管理员可以一键恢复。

create table if not exists public.node_edits (
  id         uuid primary key default gen_random_uuid(),
  node_id    uuid not null references public.ranking_nodes (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete set null,
  before     jsonb not null,
  after      jsonb not null,
  reverted   boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists node_edits_node_idx on public.node_edits (node_id, created_at desc);

alter table public.node_edits enable row level security;
drop policy if exists node_edits_read on public.node_edits;
create policy node_edits_read on public.node_edits for select using (true);
grant select on public.node_edits to anon, authenticated;
-- 不开放直接写入：只能通过下面的函数

-- 普通用户编辑食材页
create or replace function public.wiki_edit_node(_id uuid, _image text, _blurb jsonb, _tips jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare _old record;
begin
  if auth.uid() is null then raise exception '请先登录'; end if;
  select id, image_url, blurb, tips into _old from ranking_nodes where id = _id and not is_hidden;
  if not found then raise exception '找不到这个食材页'; end if;
  if exists (select 1 from ranking_nodes c where c.parent_id = _id) and not is_admin() then
    raise exception '分类页只有管理员能编辑';
  end if;
  if _image is not null and _image <> '' and _image !~ '^https://' then raise exception '照片网址要以 https:// 开头'; end if;
  if length(coalesce(_blurb::text, '')) + length(coalesce(_tips::text, '')) > 60000 then raise exception '内容太长了'; end if;
  -- 内容没变就不记
  if _old.image_url is not distinct from nullif(_image, '') and _old.blurb is not distinct from _blurb and _old.tips is not distinct from _tips then return; end if;

  update ranking_nodes set image_url = nullif(_image, ''), blurb = coalesce(_blurb, '{}'::jsonb), tips = coalesce(_tips, '{}'::jsonb) where id = _id;
  insert into node_edits (node_id, user_id, before, after) values (
    _id, auth.uid(),
    jsonb_build_object('image_url', _old.image_url, 'blurb', _old.blurb, 'tips', _old.tips),
    jsonb_build_object('image_url', nullif(_image, ''), 'blurb', _blurb, 'tips', _tips));
end $$;
revoke all on function public.wiki_edit_node(uuid, text, jsonb, jsonb) from public, anon;
grant execute on function public.wiki_edit_node(uuid, text, jsonb, jsonb) to authenticated;

-- 管理员：把食材页恢复到某次编辑之前的样子
create or replace function public.wiki_revert_edit(_edit uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _e record; _cur record;
begin
  if not is_admin() then raise exception '只有管理员可以恢复'; end if;
  select * into _e from node_edits where id = _edit;
  if not found then raise exception '找不到这条记录'; end if;
  select image_url, blurb, tips into _cur from ranking_nodes where id = _e.node_id;
  update ranking_nodes set image_url = _e.before->>'image_url', blurb = coalesce(_e.before->'blurb', '{}'::jsonb), tips = coalesce(_e.before->'tips', '{}'::jsonb) where id = _e.node_id;
  update node_edits set reverted = true where node_id = _e.node_id and created_at >= _e.created_at;
  insert into node_edits (node_id, user_id, before, after, reverted) values (
    _e.node_id, auth.uid(),
    jsonb_build_object('image_url', _cur.image_url, 'blurb', _cur.blurb, 'tips', _cur.tips),
    _e.before, true);
end $$;
revoke all on function public.wiki_revert_edit(uuid) from public, anon;
grant execute on function public.wiki_revert_edit(uuid) to authenticated;

-- 编辑记录（带编辑人的名字）
create or replace function public.node_edit_log(_node uuid)
returns table (id uuid, user_id uuid, display_name text, avatar_url text, created_at timestamptz, reverted boolean, before jsonb, after jsonb)
language sql stable security definer set search_path = public as $$
  select e.id, e.user_id, p.display_name, p.avatar_url, e.created_at, e.reverted, e.before, e.after
  from node_edits e left join profiles p on p.id = e.user_id
  where e.node_id = _node order by e.created_at desc limit 50
$$;
grant execute on function public.node_edit_log(uuid) to anon, authenticated;
