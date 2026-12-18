-- 燕麦：整理食材库里重复的燕麦条目，并关联到「燕麦」分类，写三语简介
update public.ingredients
   set name_key = 'oats', name = '{"zh":"燕麦","en":"Oats","ko":"귀리"}'
 where id = '8bdedd2a-09d1-47d3-a0a5-525ac9ce1bca';

update public.ingredients set merged_into = '8bdedd2a-09d1-47d3-a0a5-525ac9ce1bca'
 where id in ('40fbbd1e-ab98-4cc8-8f0c-84a6f5a91c0a', 'af3eccc8-aff0-4c24-999f-03132e33ed54', 'ddff1c11-7a55-4802-86cd-33a1cef5a952');

update public.ranking_nodes
   set ingredient_id = '8bdedd2a-09d1-47d3-a0a5-525ac9ce1bca',
       blurb = '{"zh":"全谷物，富含膳食纤维，饱腹感强。适合做隔夜燕麦、燕麦粥和能量球。","en":"A whole grain rich in fibre that keeps you full. Great for overnight oats, porridge and energy balls.","ko":"식이섬유가 풍부한 통곡물로 포만감이 오래가요. 오버나이트 오트밀, 오트밀 죽, 에너지볼에 잘 어울려요."}'
 where slug = 'food-grain-oats';
