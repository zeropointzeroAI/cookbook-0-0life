-- 第 1 批：删除「0糖0添加」分类和标签（全站都是 0糖0添加），顺带删除「高蛋白」「可提前做」标签
-- 只删分类/标签本身和它们与菜谱的关联，菜谱内容不受影响
begin;

delete from item_categories where category_id in (select id from categories where slug = 'no-sugar');
delete from categories where slug = 'no-sugar';

delete from item_tags where tag_id in (select id from tags where slug in ('no-sugar', 'high-protein', 'make-ahead'));
delete from tags where slug in ('no-sugar', 'high-protein', 'make-ahead');

commit;

-- 检查：下面应该返回 0 行
select slug from categories where slug = 'no-sugar'
union all
select slug from tags where slug in ('no-sugar', 'high-protein', 'make-ahead');
