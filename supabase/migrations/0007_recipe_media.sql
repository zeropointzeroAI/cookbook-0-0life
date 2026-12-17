-- 菜谱的图片 / 视频轮播：封面图之外，可以再加多张图片和视频链接
-- media: [{"type":"image","url":"…"}, {"type":"video","url":"https://youtu.be/…"}]
alter table public.recipe_details add column if not exists media jsonb not null default '[]'::jsonb;
