-- 食材表补全中英韩名：用食材库里关联的节点名称补上缺的语言
-- 例如 carrot 原来只有 {en: carrot, ko: 당근}，补上 zh: 胡萝卜；onion 补上 洋葱
-- 已经有的名字保留不动，只补空着的
update ingredients i
set name = n.name || coalesce(i.name, '{}'::jsonb) - (select coalesce(array_agg(k), '{}') from jsonb_each_text(coalesce(i.name, '{}'::jsonb)) e(k, v) where v = '')
from (
  select distinct on (ingredient_id) ingredient_id, jsonb_strip_nulls(name) as name
  from ranking_nodes where ingredient_id is not null and domain = 'food'
  order by ingredient_id, slug
) n
where i.id = n.ingredient_id
  and exists (select 1 from unnest(array['zh','en','ko']) l where coalesce(i.name ->> l, '') = '');

select name_key, name from ingredients where name_key in ('carrot', 'onion', 'butter', 'milk', 'broccoli', 'lettuce');
