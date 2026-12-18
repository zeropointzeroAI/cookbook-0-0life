-- 步骤里写出用量：每一步提到食材时，把「多少」写在食材前面
-- 牛肉海带汤（顺便把英文标题改成 Title Case）、奇亚籽早餐布丁、味噌香蕉 / 抹茶 / 无花果榛子奇亚籽布丁

update public.items set title = jsonb_set(title, '{en}', '"Mom''s Beef Seaweed Soup (Miyeok-Guk)"')
where id = 'b92ec0fc-e62d-47fb-b6c5-6358380199e3';

update public.recipe_details set steps = $j$[
 {"text":{"zh":"用厨房纸吸干 180 g 牛肉表面的血水。","en":"Pat 180 g beef dry with kitchen paper to soak up any blood.","ko":"키친타올로 소고기 180g의 핏물을 닦아요."}},
 {"text":{"zh":"把 20 g 干海带放进 500 ml 清水里泡 10 分钟。","en":"Soak 20 g dried seaweed in 500 ml water for 10 minutes.","ko":"건미역 20g을 물 500ml에 10분간 불려요."}},
 {"text":{"zh":"用剪刀把泡开的海带剪成方便入口的大小，用筛网捞出。泡海带的水留着，等下可以代替清水煮汤。","en":"Cut the softened seaweed into bite-size pieces with scissors and drain it in a sieve. Keep the soaking water — you can use it instead of plain water for the soup.","ko":"불린 미역을 가위로 먹기 좋게 자르고 체에 건져요. 미역 불린 물은 버리지 말고 국물로 써요."}},
 {"text":{"zh":"锅中火烧热，倒入 13 g（1 大匙）香油，下 15 g（1 大匙）蒜末和牛肉翻炒。","en":"Heat a pot over medium heat, add 13 g (1 tbsp) sesame oil, then 15 g (1 tbsp) minced garlic and the beef, and stir-fry.","ko":"중불로 달군 냄비에 참기름 13g(1큰술)을 두르고 다진마늘 15g(1큰술)과 소고기를 볶아요."}},
 {"text":{"zh":"牛肉表面熟到一半时，加 18 g（1 大匙）汤酱油继续炒。","en":"When the beef is about half browned, add 18 g (1 tbsp) soup soy sauce and keep stirring.","ko":"소고기 겉면이 절반쯤 익으면 국간장 18g(1큰술)을 넣어 볶아요."}},
 {"text":{"zh":"放入海带，翻炒到海带变成鲜绿色。","en":"Add the seaweed and stir-fry until it turns bright green.","ko":"미역을 넣고 푸른색이 될 때까지 달달 볶아요."}},
 {"text":{"zh":"倒入 400 ml 淘米水（或泡海带的水），开大火。","en":"Pour in 400 ml rice-rinsing water (or the seaweed soaking water) and turn the heat to high.","ko":"쌀뜨물(또는 미역 불린 물) 400ml를 붓고 강불로 올려요."}},
 {"text":{"zh":"汤滚后再加 1 L 水，再次煮滚后转中小火炖 15 分钟。","en":"Once it boils, add 1 L more water. When it boils again, lower to medium-low and simmer for 15 minutes.","ko":"끓기 시작하면 물 1L를 더 넣고, 다시 끓으면 중약불로 줄여 15분간 끓여요."}},
 {"text":{"zh":"加入剩下的 18 g（1 大匙）汤酱油，尝一下，不够咸再加少许盐。妈妈味道的海带汤就完成了。","en":"Add the remaining 18 g (1 tbsp) soup soy sauce, taste, and season with a pinch of salt if needed. Mom's seaweed soup is ready.","ko":"남은 국간장 18g(1큰술)을 넣고 부족한 간은 소금 약간으로 맞추면 엄마 손맛 미역국 완성이에요."}}
]$j$::jsonb where item_id = 'b92ec0fc-e62d-47fb-b6c5-6358380199e3';

update public.recipe_details set steps = $j$[
 {"text":{"zh":"把 300 ml 无糖杏仁奶、120 g 香蕉、16 g 坚果酱、5 g 无糖糖浆和 60 g 冷冻蓝莓放进搅拌机，打到细腻顺滑。","en":"Put 300 ml unsweetened almond milk, 120 g banana, 16 g nut butter, 5 g sugar-free syrup and 60 g frozen blueberries in a blender and blend until silky smooth.","ko":"무가당 아몬드 우유 300ml, 바나나 120g, 견과 버터 16g, 무설탕 시럽 5g, 냉동 블루베리 60g을 블렌더에 넣고 곱고 부드럽게 갈아요."}},
 {"text":{"zh":"倒进玻璃杯或带盖的罐子，加入 50 g 奇亚籽拌匀。","en":"Pour it into a glass or a jar with a lid and stir in 50 g chia seeds.","ko":"유리컵이나 뚜껑 있는 병에 붓고 치아씨드 50g을 넣어 잘 섞어요."}},
 {"text":{"zh":"盖好放冰箱过夜，或至少 6 小时，让奇亚籽吸水膨胀、凝固成布丁。可以直接吃，也可以撒上新鲜水果和燕麦片。","en":"Cover and refrigerate overnight, or at least 6 hours, until the chia seeds swell and it sets. Eat as is, or top with fresh fruit and oats.","ko":"뚜껑을 덮어 냉장고에서 하룻밤, 최소 6시간 두면 치아씨드가 불어 푸딩처럼 굳어요. 그대로 먹거나 생과일과 오트밀을 올려요."}}
]$j$::jsonb where item_id = '16dd828e-f226-47ce-b801-dc9d6c53ad63';

update public.recipe_details set steps = $j$[
 {"text":{"zh":"把 15 g 奇亚籽、50 ml 开菲尔、50 ml 无糖植物奶和 5 g 无糖糖浆放进罐子里拌匀，静置 5–10 分钟。","en":"Stir 15 g chia seeds, 50 ml kefir, 50 ml unsweetened plant milk and 5 g sugar-free syrup together in a jar, then leave for 5–10 minutes.","ko":"병에 치아씨드 15g, 케피어 50ml, 무가당 식물성 우유 50ml, 무설탕 시럽 5g을 넣고 잘 섞은 뒤 5~10분 둬요."}},
 {"text":{"zh":"再搅一次把结块打散，继续静置约 10 分钟，直到变稠。","en":"Stir again to break up any clumps and leave about 10 more minutes until thick.","ko":"한 번 더 저어 뭉친 곳을 풀고, 걸쭉해질 때까지 10분 정도 더 둬요."}},
 {"text":{"zh":"等待时，把 60 g 香蕉（半根）和 9 g 白味噌一起压成泥，剩下的 60 g 香蕉切片。","en":"Meanwhile, mash 60 g banana (half) with 9 g white miso, and slice the remaining 60 g banana.","ko":"기다리는 동안 바나나 60g(반 개)과 백된장 9g을 함께 으깨고, 남은 바나나 60g은 슬라이스해요."}},
 {"text":{"zh":"在奇亚籽布丁上依次铺味噌香蕉泥、200 g 希腊酸奶和香蕉片，最后撒 2 g 可可粉。冷藏可保存 3 天。","en":"Layer the miso banana mash, 200 g Greek yoghurt and the banana slices on the chia pudding, then dust with 2 g cacao. Keeps 3 days in the fridge.","ko":"치아 푸딩 위에 미소 바나나, 그릭요거트 200g, 바나나 슬라이스를 차례로 올리고 카카오 파우더 2g을 뿌려요. 냉장 3일 보관 가능해요."}}
]$j$::jsonb where item_id = 'fa5ad855-b6e1-49ab-87a7-baf0d97b4e10';

update public.recipe_details set steps = $j$[
 {"text":{"zh":"把 20 g 奇亚籽、2 g 抹茶粉、100 g 希腊酸奶、75 ml 清水和 5 g 无糖糖浆放进碗里拌匀。","en":"Mix 20 g chia seeds, 2 g matcha, 100 g Greek yoghurt, 75 ml water and 5 g sugar-free syrup in a bowl.","ko":"볼에 치아씨드 20g, 말차 2g, 그릭요거트 100g, 물 75ml, 무설탕 시럽 5g을 넣고 섞어요."}},
 {"text":{"zh":"盖上冷藏 10 分钟，取出搅散结块，再冷藏 10 分钟到变稠。","en":"Cover and chill for 10 minutes, stir to break up clumps, then chill another 10 minutes until thick.","ko":"덮어서 10분 냉장한 뒤 저어서 뭉친 곳을 풀고, 걸쭉해질 때까지 10분 더 냉장해요."}},
 {"text":{"zh":"舀进杯子，铺上剩下的 100 g 酸奶，放 30 g 草莓片，撒 10 g 火麻仁。","en":"Spoon into a glass, top with the remaining 100 g yoghurt, 30 g sliced strawberries and 10 g hemp seeds.","ko":"컵에 담고 남은 요거트 100g, 딸기 30g을 올린 뒤 햄프씨드 10g을 뿌려요."}}
]$j$::jsonb where item_id = 'f13fedc2-07f2-48d9-be1e-6a44d4755abd';

update public.recipe_details set steps = $j$[
 {"text":{"zh":"把 15 g 奇亚籽、100 g 希腊酸奶、50 ml 清水和 5 g 无糖糖浆拌匀，盖上冷藏 10 分钟；搅散结块后再冷藏 10 分钟到变稠。","en":"Mix 15 g chia seeds, 100 g Greek yoghurt, 50 ml water and 5 g sugar-free syrup. Cover and chill 10 minutes, stir out any clumps, then chill 10 more minutes until thick.","ko":"치아씨드 15g, 그릭요거트 100g, 물 50ml, 무설탕 시럽 5g을 섞어 덮고 10분 냉장해요. 저어서 뭉친 곳을 푼 뒤 걸쭉해질 때까지 10분 더 둬요."}},
 {"text":{"zh":"等待时，把 115 g 无花果碎、1 g 肉桂粉和 30 ml 水放进小锅，小火煮约 5 分钟到变软；离火用叉子压成酱。","en":"Meanwhile, simmer 115 g chopped figs with 1 g cinnamon and 30 ml water for about 5 minutes until soft, then take off the heat and mash with a fork.","ko":"그동안 작은 냄비에 다진 무화과 115g, 시나몬 1g, 물 30ml를 넣고 약불에서 5분쯤 부드러워질 때까지 끓인 뒤 포크로 으깨요."}},
 {"text":{"zh":"杯底放一半奇亚籽布丁，铺 50 g 酸奶和一半无花果酱；再放剩下的布丁、50 g 酸奶和无花果酱，最后撒 20 g 烤榛子。","en":"Spoon in half the chia pudding, add 50 g yoghurt and half the fig compote, then the rest of the pudding, another 50 g yoghurt and the remaining fig, and finish with 20 g toasted hazelnuts.","ko":"컵에 치아 푸딩 절반, 요거트 50g, 무화과 콤포트 절반을 올리고, 남은 푸딩, 요거트 50g, 남은 무화과를 다시 올린 뒤 구운 헤이즐넛 20g을 뿌려요."}}
]$j$::jsonb where item_id = 'a241f5ff-c1f6-47ed-b780-c34a442530c4';
