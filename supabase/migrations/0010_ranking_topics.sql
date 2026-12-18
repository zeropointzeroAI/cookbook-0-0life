-- =====================================================================
-- 0.0_Cook  —  主题榜可以收录「食材分类」（不只是产品）
-- 例：十大天然控糖替代品 → 阿洛酮糖、罗汉果、椰枣 …（每条带三语推荐理由）
-- 用法：Supabase → SQL Editor → 粘贴整个文件 → Run（可重复运行）
-- =====================================================================

create table if not exists public.ranking_topics (
  ranking_id uuid not null references public.rankings (id) on delete cascade,
  node_id    uuid not null references public.ranking_nodes (id) on delete cascade,
  rank       integer not null,
  note       jsonb not null default '{}'::jsonb,   -- 推荐理由 {"zh","en","ko"}
  primary key (ranking_id, node_id)
);
create index if not exists ranking_topics_order on public.ranking_topics (ranking_id, rank);

alter table public.ranking_topics enable row level security;
drop policy if exists ranking_topics_read on public.ranking_topics;
drop policy if exists ranking_topics_write on public.ranking_topics;
create policy ranking_topics_read  on public.ranking_topics for select using (exists (select 1 from public.rankings r where r.id = ranking_id));
create policy ranking_topics_write on public.ranking_topics for all using (public.is_admin()) with check (public.is_admin());
grant select on public.ranking_topics to anon, authenticated;
grant insert, update, delete on public.ranking_topics to authenticated;
