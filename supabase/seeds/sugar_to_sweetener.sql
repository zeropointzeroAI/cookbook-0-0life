-- 白糖 / 冰糖 / 砂糖 → 代糖
-- 查过了：所有菜谱的食材和步骤里已经都是阿洛酮糖，没有在用白糖、冰糖（简介里只是写「用阿洛酮糖代替白糖」）。
-- 剩下的只有食材表里以前导入留下的「糖」条目：把它们全部并进「代糖」，以后菜谱里出现白糖、冰糖，下划线会链接到代糖页面。
update ingredients o set merged_into = t.id, review = false
from ingredients t
where t.name_key = 'sugar-free sweetener' and t.merged_into is null
  and o.id <> t.id
  and (o.name_key in ('sugar', 'white sugar', 'rock sugar', '설탕', '백설탕', 'brown sugar', 'cane sugar', 'granulated sugar')
       or o.name_key ~ '^(rock sugar|sugar|冰糖|白糖)\s*(/|or|：|:)'
       or o.name ->> 'zh' in ('白糖', '冰糖', '砂糖', '白砂糖', '红糖', '蔗糖'));

-- 代糖的别名里加上这些叫法（菜谱里写「白糖」「冰糖」时也认得出来）
update ingredients set aliases = array(select distinct x from unnest(coalesce(aliases, '{}') || array['白糖','冰糖','砂糖','白砂糖','sugar','white sugar','rock sugar','설탕','백설탕']) x)
where name_key = 'sugar-free sweetener';

select o.name_key as 已并进代糖的条目 from ingredients o join ingredients t on t.id = o.merged_into where t.name_key = 'sugar-free sweetener';
