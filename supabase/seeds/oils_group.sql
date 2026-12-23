-- 油脂坚果 › 食用油（新的一层），把各种油放到它下面
begin;

-- ① 新建「食用油」这一层
insert into ranking_nodes (parent_id, domain, slug, name, icon, position, blurb)
select p.id, 'food', 'food-fat-oils', '{"zh":"食用油","en":"Cooking Oils","ko":"식용유"}'::jsonb, 'oliveOil', 0,
  jsonb_build_object(
    'zh', '凉拌用初榨、高温用耐热的油，每次少量就够',
    'en', 'Extra virgin for raw dishes, heat-stable oils for high heat — a little goes a long way',
    'ko', '무침엔 엑스트라 버진, 센 불엔 열에 강한 기름. 조금씩만 써도 충분해요')
from ranking_nodes p where p.slug = 'food-fat'
on conflict (slug) do nothing;

-- ② 各种油搬到「食用油」下面（链接不变）
update ranking_nodes c set parent_id = g.id
from ranking_nodes g
where g.slug = 'food-fat-oils'
  and c.slug in ('food-fat-olive-oil', 'food-fat-refined-olive-oil', 'food-fat-sesame-oil', 'food-fat-perilla-oil',
                 'food-fat-walnut-oil', 'food-fat-avocado-oil', 'food-fat-camellia-oil', 'food-fat-flaxseed-oil', 'food-fat-coconut-oil');

-- ③ 食材表：「食用油」作为正式食材，连到这一层；其他写法并进来
insert into ingredients (name_key, name, aliases)
values ('cooking oil', '{"zh":"食用油","en":"Cooking Oil","ko":"식용유"}'::jsonb,
        array['vegetable oil','neutral cooking oil','neutral oil','oil','植物油','油','식물성 기름'])
on conflict (name_key) do update set name = excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases, '{}') || excluded.aliases) x);
update ingredients set review = false where name_key = 'cooking oil';

update ingredients o set merged_into = t.id
from ingredients t
where t.name_key = 'cooking oil'
  and o.id <> t.id and o.merged_into is null
  and o.name_key in ('vegetable oil', 'neutral cooking oil', '식용유', 'vegetable oil / 植物油', '食用油 适量', 'cooking oil / 食用油（防止瘦肉发柴）');

update ranking_nodes set ingredient_id = (select id from ingredients where name_key = 'cooking oil')
where slug = 'food-fat-oils' and ingredient_id is null;

-- ④ 顺手清理「新食材」列表：不是食材的标题行、清水 → 不显示；明显重复的并进正式食材
update ingredients set review = false
where name_key in ('water', '물', 'main ingredients', 'sheets', '葱姜与香料', 'kimchi brine', '调味料（精确克数）', '食材分量（全部以克数标识）');

update ingredients o set merged_into = t.id
from (values ('瓣 大蒜', 'garlic'), ('胡椒粉 适量', 'black pepper'), ('ground cumin  孜然粉', 'cumin'), ('ground cumin 孜然粉', 'cumin'),
             ('smoked paprika', 'paprika'), ('dried chili or bird''s eye chili', 'chili peppers'), ('달걀흰자', 'eggs'))
     m(old_key, new_key)
join ingredients t on t.name_key = m.new_key and t.merged_into is null
where o.name_key = m.old_key and o.id <> t.id and o.merged_into is null;

-- 「A 或 B」这种写在一起的不是一个食材：删掉，菜谱里会分别认出 A 和 B，各自链接到自己的食材页
delete from ingredients i
where (i.name_key ~* '\s(or|and|&)\s' or i.name_key ~ '或')
  and not exists (select 1 from ranking_nodes n where n.ingredient_id = i.id)
  and not exists (select 1 from ingredient_products p where p.ingredient_id = i.id)
  and not exists (select 1 from ingredients x where x.merged_into = i.id);

commit;

select c.slug, c.name->>'zh' as 名称 from ranking_nodes c join ranking_nodes g on g.id = c.parent_id where g.slug = 'food-fat-oils' order by c.position;
