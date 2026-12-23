-- 修正：「切达或马苏里拉」「花生酱或杏仁酱」这类是两个食材，不能并进其中一个
-- 删掉这些「A 或 B」的合成条目，菜谱里会分别认出 A 和 B，各自链接到自己的食材页
delete from ingredients i
where (i.name_key ~* '\s(or|and|&)\s' or i.name_key ~ '或')
  and not exists (select 1 from ranking_nodes n where n.ingredient_id = i.id)
  and not exists (select 1 from ingredient_products p where p.ingredient_id = i.id)
  and not exists (select 1 from ingredients x where x.merged_into = i.id);

select count(*) as 还剩的或字条目 from ingredients where name_key ~* '\s(or|and|&)\s' or name_key ~ '或';
