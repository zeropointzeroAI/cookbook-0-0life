-- Our Mission 页面用：「无糖无添加」菜谱标签。可以重复运行。
insert into public.categories (type, slug, name, sort_order)
values ('recipe', 'no-sugar', '{"zh":"无糖无添加","en":"No sugar, no additives","ko":"무설탕·무첨가"}'::jsonb, 0)
on conflict (type, slug) do update set name = excluded.name;
