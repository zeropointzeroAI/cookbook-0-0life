-- 食材页：「怎么挑」「怎么保存」两个可折叠板块
-- 结构：{"choose": {"zh": "", "en": "", "ko": ""}, "store": {"zh": "", "en": "", "ko": ""}}
alter table public.ranking_nodes add column if not exists tips jsonb not null default '{}'::jsonb;
notify pgrst, 'reload schema';
