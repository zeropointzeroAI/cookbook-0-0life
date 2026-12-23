-- 补一批常用食材（带三语名和别名），菜谱里的这些词就会自动加下划线、连到食材页
-- 需要先跑过 0011。可以重复运行
insert into public.ingredients (name_key, name, aliases, allergens) values
  ('beef',          '{"en":"Beef","zh":"牛肉","ko":"소고기"}',             '{beef brisket,brisket,beef chuck,stewing beef,牛腩,牛肉块,양지,소고기 양지}', '{meat}'),
  ('potato',        '{"en":"Potato","zh":"土豆","ko":"감자"}',             '{马铃薯,洋芋}', '{}'),
  ('scallion',      '{"en":"Scallion","zh":"小葱","ko":"쪽파"}',           '{scallions,葱,香葱,葱花,쪽파}', '{}'),
  ('cooking wine',  '{"en":"Cooking Wine","zh":"料酒","ko":"맛술"}',        '{shaoxing wine,rice wine,黄酒,绍兴酒,미림}', '{gluten}'),
  ('mirin',         '{"en":"Mirin","zh":"味淋","ko":"미림"}',              '{味醂}', '{}'),
  ('allulose',      '{"en":"Allulose","zh":"阿洛酮糖","ko":"알룰로스"}',     '{allulose syrup,阿洛酮糖浆,알룰로스 시럽}', '{}'),
  ('rock sugar',    '{"en":"Rock Sugar","zh":"冰糖","ko":"얼음설탕"}',      '{}', '{}'),
  ('pork',          '{"en":"Pork","zh":"猪肉","ko":"돼지고기"}',            '{pork shoulder,pork loin,pork front leg,猪前腿肉,猪里脊,앞다리살,목살}', '{meat}'),
  ('chicken',       '{"en":"Chicken","zh":"鸡肉","ko":"닭고기"}',           '{chicken breast,chicken thigh,鸡胸肉,鸡腿肉,닭가슴살,닭다리살}', '{meat}'),
  ('garlic',        '{"en":"Garlic","zh":"大蒜","ko":"마늘"}',              '{garlic cloves,蒜,蒜瓣,蒜末,다진 마늘}', '{}'),
  ('ginger',        '{"en":"Ginger","zh":"生姜","ko":"생강"}',              '{姜,姜片,姜末}', '{}'),
  ('green onion',   '{"en":"Green Onion","zh":"大葱","ko":"대파"}',          '{leek,葱段}', '{}'),
  ('black pepper',  '{"en":"Black Pepper","zh":"黑胡椒","ko":"후추"}',        '{ground black pepper,pepper,胡椒粉,黑胡椒粉,후춧가루}', '{}'),
  ('sesame oil',    '{"en":"Sesame Oil","zh":"芝麻油","ko":"참기름"}',        '{香油,麻油}', '{sesame}'),
  ('brewed soy sauce', '{"en":"Brewed Soy Sauce","zh":"酿造酱油","ko":"양조간장"}', '{naturally brewed soy sauce,soy sauce,酱油,生抽,간장,진간장}', '{soy,gluten}')
on conflict (name_key) do update set
  name = public.ingredients.name || excluded.name,
  aliases = (select array(select distinct unnest(public.ingredients.aliases || excluded.aliases))),
  allergens = case when public.ingredients.allergens = '{}' then excluded.allergens else public.ingredients.allergens end;

-- 检查
select name_key, name->>'zh' zh, array_length(aliases, 1) aliases from public.ingredients
where name_key in ('beef','potato','scallion','cooking wine','mirin','allulose','brewed soy sauce') order by 1;
