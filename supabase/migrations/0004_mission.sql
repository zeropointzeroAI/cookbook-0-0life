-- Our Mission 页面用：「0糖0添加」菜谱标签。可以重复运行。
insert into public.categories (type, slug, name, sort_order)
values ('recipe', 'no-sugar', '{"zh":"0糖0添加","en":"0 Sugar & 0 Processing","ko":"설탕 0·첨가물 0"}'::jsonb, 0)
on conflict (type, slug) do update set name = excluded.name;
