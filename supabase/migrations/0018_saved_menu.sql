-- 0018 保存的是「这周的菜谱」：在保存记录里加一栏 menu，存下当时每天放了哪些菜
-- （购物清单仍然在 items 里，弹窗里点「查看清单」才显示）
alter table public.shopping_lists add column if not exists menu jsonb not null default '[]'::jsonb; -- [{day, slot, id, title, cover, minutes}]
