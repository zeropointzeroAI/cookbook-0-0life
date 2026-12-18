-- =====================================================================
-- 0.0_Cook  —  产品页改版：排行榜并入「全部产品」
-- 1) 分类（ranking_nodes）加照片和三语简介：食材页顶部的圆形照片 + 简述
-- 2) 每个产品的收藏数（只给数字，不暴露是谁收藏的），用于「最多收藏」排序
-- 用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可重复运行）
-- =====================================================================

alter table public.ranking_nodes add column if not exists image_url text;
alter table public.ranking_nodes add column if not exists blurb jsonb not null default '{}'::jsonb;

create or replace function public.bookmark_counts(_ids uuid[])
returns table (item_id uuid, n integer)
language sql stable security definer set search_path = '' as $$
  select b.item_id, count(*)::integer
  from public.bookmarks b
  where b.item_id = any(_ids)
  group by b.item_id;
$$;
grant execute on function public.bookmark_counts(uuid[]) to anon, authenticated;
