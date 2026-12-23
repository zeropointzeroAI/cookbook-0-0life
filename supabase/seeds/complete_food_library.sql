-- 食材库补全：照片 / 三语简介 / 关联食材表
-- 只填空白，不覆盖已有内容。可重复运行。
begin;

-- 1) 照片（只补没有照片的）
update ranking_nodes set image_url='https://images.pexels.com/photos/41165120/pexels-photo-41165120.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-dairy-cheese-cheddar' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/12449964/pexels-photo-12449964.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-dairy-cheese-cream-cheese' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/3693280/pexels-photo-3693280.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-dairy-cheese-parmesan' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/38490934/pexels-photo-38490934.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fat-camellia-oil' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/3066951/pexels-photo-3066951.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fat-flaxseed-oil' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/39882364/pexels-photo-39882364.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fat-perilla-oil' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/8469437/pexels-photo-8469437.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fat-walnut-oil' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/38579939/pexels-photo-38579939.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-black-purple-plum' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/12945019/pexels-photo-12945019.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-black-purple-raisins' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/15834159/pexels-photo-15834159.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-green-shine-muscat' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/7657243/pexels-photo-7657243.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-red-seedless-red-grapes' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/16965810/pexels-photo-16965810.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-white-lychee' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/2568457/pexels-photo-2568457.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-white-mangosteen' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/31024463/pexels-photo-31024463.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-white-pear' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/4397752/pexels-photo-4397752.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-yellow-orange-cantaloupe' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/17903817/pexels-photo-17903817.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-yellow-orange-golden-melon' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/5735584/pexels-photo-5735584.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-yellow-orange-mandarin' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/28613331/pexels-photo-28613331.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-yellow-orange-papaya' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/9306017/pexels-photo-9306017.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-yellow-orange-peach' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/37284807/pexels-photo-37284807.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-fruit-yellow-orange-pineapple' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/12987562/pexels-photo-12987562.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-grain-corn' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/6287354/pexels-photo-6287354.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-grain-pasta' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/34152806/pexels-photo-34152806.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-grain-rice-glutinous-rice' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/36346840/pexels-photo-36346840.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-grain-rice-white-rice' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/12284683/pexels-photo-12284683.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-grain-whole-wheat-bread' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/17975575/pexels-photo-17975575.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beans-mung-bean-sprouts' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/18358654/pexels-photo-18358654.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beans-mung-beans' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/6316675/pexels-photo-6316675.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beans-red-beans' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/4963963/pexels-photo-4963963.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beans-snow-peas' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/36346265/pexels-photo-36346265.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beans-soybean-sprouts' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/36063252/pexels-photo-36063252.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beans-soybeans' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/27743370/pexels-photo-27743370.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-beef' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/5769376/pexels-photo-5769376.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-chicken' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/8351647/pexels-photo-8351647.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-fish-cod' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/39118581/pexels-photo-39118581.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-fish-mackerel' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/31916852/pexels-photo-31916852.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-pork' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/16496288/pexels-photo-16496288.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-protein-turkey' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/20843711/pexels-photo-20843711.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-basics-brewed-soy-sauce' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/18341856/pexels-photo-18341856.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-basics-cooking-wine' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/18206010/pexels-photo-18206010.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-basics-vinegar' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/12507786/pexels-photo-12507786.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-herbs-basil' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/3338495/pexels-photo-3338495.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-herbs-cilantro' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/4621597/pexels-photo-4621597.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-herbs-oregano' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/13354859/pexels-photo-13354859.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-herbs-parsley' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/10487762/pexels-photo-10487762.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-spices-cumin' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/5213945/pexels-photo-5213945.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-spices-curry-powder' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/4199062/pexels-photo-4199062.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-season-spices-paprika' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/6316542/pexels-photo-6316542.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-black-purple-eggplant' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/30874708/pexels-photo-30874708.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-black-purple-laver' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/7543203/pexels-photo-7543203.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-black-purple-purple-cabbage' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/6646161/pexels-photo-6646161.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-black-purple-wood-ear' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/2893635/pexels-photo-2893635.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-green-green-pepper' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/5758605/pexels-photo-5758605.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-red-beet' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/19689774/pexels-photo-19689774.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-red-chili' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/191043/pexels-photo-191043.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-red-red-radish' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/13422417/pexels-photo-13422417.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-white-mushroom' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/18473570/pexels-photo-18473570.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-white-napa-cabbage' and (image_url is null or image_url='');
update ranking_nodes set image_url='https://images.pexels.com/photos/7214603/pexels-photo-7214603.jpeg?auto=compress&cs=tinysrgb&w=600&h=600&fit=crop' where slug='food-veg-white-radish' and (image_url is null or image_url='');

-- 2) 简介（只补空的）
update ranking_nodes set blurb=jsonb_build_object('zh','选无糖原味的，奶香自己会说话','en','Go plain and unsweetened — let the dairy speak for itself','ko','무가당 플레인으로, 우유 본연의 맛을 즐겨요') where slug='food-dairy' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','天然奶酪看配料：只有奶、盐、菌种和凝乳酶','en','Real cheese is just milk, salt, cultures and rennet','ko','진짜 치즈는 우유, 소금, 유산균, 레닛뿐이에요') where slug='food-dairy-cheese' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','风味浓郁的硬质奶酪，越陈越香，适合夹三明治、焗烤和做墨西哥卷饼。','en','A firm cheese that gets sharper with age — great in sandwiches, bakes and quesadillas.','ko','숙성될수록 풍미가 깊어지는 단단한 치즈로 샌드위치, 그라탕, 퀘사디아에 좋아요.') where slug='food-dairy-cheese-cheddar' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','质地柔滑、微酸，抹贝果、做无糖芝士蛋糕或调酱都好用。','en','Smooth and lightly tangy — spread on bagels, bake into sugar-free cheesecake or stir into sauces.','ko','부드럽고 살짝 새콤해 베이글에 바르거나 무설탕 치즈케이크, 소스에 써요.') where slug='food-dairy-cheese-cream-cheese' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','长时间熟成的硬质奶酪，鲜味十足，擦一点在意面、沙拉上就够香。','en','Long-aged and full of umami — a light grating over pasta or salad goes a long way.','ko','오래 숙성해 감칠맛이 진해요. 파스타나 샐러드에 조금만 갈아 올려도 충분히 고소해요.') where slug='food-dairy-cheese-parmesan' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','好油脂不怕吃，选对油、控制量','en','Good fats are welcome — choose the right oil, mind the amount','ko','좋은 지방은 괜찮아요. 맞는 기름을 고르고 양을 조절해요') where slug='food-fat' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','当甜点吃，选新鲜整颗，不喝果汁','en','Fruit is dessert — eat it whole and fresh, not as juice','ko','과일은 디저트처럼, 주스 말고 통째로 먹어요') where slug='food-fruit' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','酸甜多汁，果皮富含多酚，连皮吃更有营养。','en','Sweet-tart and juicy; the skin holds most of the polyphenols, so eat it whole.','ko','새콤달콤하고 즙이 많아요. 껍질에 폴리페놀이 많으니 껍질째 드세요.') where slug='food-fruit-black-purple-plum' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','天然浓缩的果甜，少量撒在燕麦或沙拉里就够，选无添加糖的。','en','Concentrated natural sweetness — a small handful in oats or salads is plenty; pick ones with no added sugar.','ko','과일 단맛이 농축되어 오트밀이나 샐러드에 조금만 넣어도 충분해요. 무가당 제품을 고르세요.') where slug='food-fruit-black-purple-raisins' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','皮薄无籽、带玫瑰香，洗净直接吃，冷冻后像果味冰沙。','en','Thin-skinned, seedless and rose-scented; eat it as is, or freeze for a sorbet-like bite.','ko','껍질이 얇고 씨가 없으며 장미 향이 나요. 그냥 먹거나 얼리면 셔벗 같아요.') where slug='food-fruit-green-shine-muscat' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','无籽方便，连皮吃能多摄取白藜芦醇，冷冻后是夏天的天然冰棒。','en','Seedless and easy; eating the skin gives you more resveratrol, and frozen they make natural ice pops.','ko','씨가 없어 편하고 껍질째 먹으면 레스베라트롤을 더 섭취해요. 얼리면 천연 아이스바예요.') where slug='food-fruit-red-seedless-red-grapes' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','果肉清甜多汁，糖分偏高，作为甜点浅尝几颗刚好。','en','Juicy and fragrant but fairly sugary — a few make a lovely dessert.','ko','과즙이 풍부하고 향긋하지만 당이 높은 편이라 디저트로 몇 알이면 충분해요.') where slug='food-fruit-white-lychee' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','果肉洁白、酸甜细腻，被称为“水果皇后”，冷藏后更清爽。','en','Snow-white segments, sweet and delicate — the “queen of fruits”, best chilled.','ko','하얀 과육이 새콤달콤하고 부드러운 과일의 여왕이에요. 차갑게 먹으면 더 상큼해요.') where slug='food-fruit-white-mangosteen' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','清脆多汁、水分足，韩国梨还能拿来腌肉，让肉更嫩。','en','Crisp and juicy; grated Korean pear is also a classic marinade that tenderises meat.','ko','아삭하고 즙이 많아요. 배를 갈아 넣으면 고기가 연해지는 천연 연육제가 돼요.') where slug='food-fruit-white-pear' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','香甜多汁、富含β-胡萝卜素，切块冷藏就是清爽的早餐水果。','en','Sweet, juicy and rich in beta-carotene — chilled cubes make an easy breakfast fruit.','ko','달고 즙이 많으며 베타카로틴이 풍부해요. 깍둑 썰어 차갑게 두면 간편한 아침 과일이에요.') where slug='food-fruit-yellow-orange-cantaloupe' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','韩国夏天的代表水果，清脆微甜，连瓤一起吃更甜。','en','Korea’s classic summer melon — crisp and lightly sweet; the seedy centre is the sweetest part.','ko','한국 여름의 대표 과일로 아삭하고 은은하게 달아요. 씨 부분이 가장 달아요.') where slug='food-fruit-yellow-orange-golden-melon' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','剥皮就能吃，富含维生素C，冬天随手补充的小零食。','en','Peel-and-eat and full of vitamin C — an easy winter snack.','ko','껍질만 까면 바로 먹는 비타민 C 간식으로 겨울에 딱이에요.') where slug='food-fruit-yellow-orange-mandarin' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','果肉软糯，含木瓜蛋白酶，饭后吃几块帮助消化。','en','Soft and buttery, with the enzyme papain — a few pieces after a meal help digestion.','ko','과육이 부드럽고 파파인 효소가 있어 식후에 몇 조각 먹으면 소화를 도와요.') where slug='food-fruit-yellow-orange-papaya' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','香气浓郁、汁水丰沛，切片配无糖酸奶就是夏日甜品。','en','Fragrant and dripping with juice — sliced over unsweetened yogurt it’s summer dessert.','ko','향이 진하고 과즙이 풍부해 무가당 요거트에 올리면 여름 디저트가 돼요.') where slug='food-fruit-yellow-orange-peach' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','酸甜开胃，含菠萝蛋白酶，能嫩肉，也适合做无糖果味酱汁。','en','Tangy and bright, with bromelain that tenderises meat — great in sugar-free fruity sauces.','ko','새콤달콤하고 브로멜라인이 고기를 연하게 해요. 무설탕 과일 소스에도 좋아요.') where slug='food-fruit-yellow-orange-pineapple' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','慢碳水：全谷物优先，白米白面少一点','en','Slow carbs: whole grains first, less white rice and flour','ko','느린 탄수화물: 통곡물 먼저, 흰쌀과 밀가루는 조금') where slug='food-grain' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','自带清甜和膳食纤维，蒸着吃、拌沙拉或做玉米饭都好。','en','Naturally sweet and fibre-rich — steam it, toss into salads or cook with rice.','ko','자연스러운 단맛과 식이섬유가 있어 쪄 먹거나 샐러드, 옥수수밥에 좋아요.') where slug='food-grain-corn' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','选全麦或豆类意面，煮到弹牙（al dente）升糖更慢。','en','Pick wholewheat or legume pasta and cook it al dente for a gentler blood-sugar rise.','ko','통밀이나 콩 파스타를 골라 알덴테로 삶으면 혈당이 더 천천히 올라요.') where slug='food-grain-pasta' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','白米混糙米、杂粮一起煮，口感好又升糖慢','en','Mix white rice with brown rice or grains — tasty and gentler on blood sugar','ko','백미에 현미·잡곡을 섞으면 맛있고 혈당도 천천히 올라요') where slug='food-grain-rice' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','韩式年糕软糯有嚼劲，炒年糕、年糕汤都离不开，注意适量。','en','Chewy Korean rice cakes for tteokbokki and tteokguk — enjoy in moderation.','ko','쫄깃한 떡은 떡볶이와 떡국에 빠질 수 없어요. 적당히 즐기세요.') where slug='food-grain-rice-cakes' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','黏糯香甜，适合做饭团、粽子和韩式甜米露的基底。','en','Sticky and fragrant — the base for rice balls, zongzi and Korean rice drinks.','ko','찰지고 고소해 주먹밥, 약밥, 식혜의 기본 재료예요.') where slug='food-grain-rice-glutinous-rice' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','糙米、黑米、豆类混在一起煮，纤维更多、饱腹更久。','en','Brown rice, black rice and beans cooked together — more fibre and longer-lasting fullness.','ko','현미, 흑미, 콩을 섞어 지으면 식이섬유가 많고 포만감이 오래가요.') where slug='food-grain-rice-mixed-grains' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','每天的主食，和糙米、杂粮一起煮能降低升糖速度。','en','The everyday staple; cooking it with brown rice or grains slows the blood-sugar rise.','ko','매일 먹는 주식으로 현미나 잡곡을 섞어 지으면 혈당이 천천히 올라요.') where slug='food-grain-rice-white-rice' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','配料表第一位是全麦粉才是真全麦，配鸡蛋牛油果就是一顿早餐。','en','Real wholewheat lists wholewheat flour first — add eggs and avocado for breakfast.','ko','원재료 첫 줄이 통밀가루여야 진짜 통밀빵이에요. 달걀, 아보카도와 아침으로 좋아요.') where slug='food-grain-whole-wheat-bread' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','每餐一掌心的蛋白质，肉蛋鱼豆轮换着吃','en','A palm of protein every meal — rotate meat, eggs, fish and beans','ko','매 끼니 손바닥만큼의 단백질, 고기·달걀·생선·콩을 돌려 먹어요') where slug='food-protein' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','植物蛋白 + 膳食纤维，一举两得','en','Plant protein and fibre in one','ko','식물성 단백질과 식이섬유를 한 번에') where slug='food-protein-beans' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','清脆爽口、热量极低，焯水一分钟就能凉拌或做拌饭。','en','Crunchy and very low in calories — blanch for a minute for namul or bibimbap.','ko','아삭하고 칼로리가 매우 낮아요. 1분 데쳐 나물이나 비빔밥에 넣어요.') where slug='food-protein-beans-mung-bean-sprouts' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','清热解暑的传统食材，煮汤、做绿豆粥或磨成绿豆饼。','en','A classic cooling ingredient — simmer into soup or porridge, or grind for mung bean pancakes.','ko','더위를 식혀 주는 전통 재료로 죽, 탕, 빈대떡에 써요.') where slug='food-protein-beans-mung-beans' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','富含膳食纤维和钾，煮红豆汤时用阿洛酮糖代替白糖。','en','High in fibre and potassium; sweeten red bean soup with allulose instead of sugar.','ko','식이섬유와 칼륨이 풍부해요. 팥죽에는 설탕 대신 알룰로스를 써요.') where slug='food-protein-beans-red-beans' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','豆荚脆甜，大火快炒一分钟就好，保留翠绿和口感。','en','Sweet, crunchy pods — a one-minute stir-fry keeps them bright and crisp.','ko','꼬투리가 달고 아삭해 센 불에 1분만 볶으면 색과 식감이 살아요.') where slug='food-protein-beans-snow-peas' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','韩国家常的豆芽，煮汤、凉拌都清爽，还能解酒。','en','Korea’s everyday sprout — light in soups and namul, and a famous hangover helper.','ko','콩나물국, 콩나물무침으로 시원하고 해장에도 좋아요.') where slug='food-protein-beans-soybean-sprouts' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','植物蛋白之王，能做豆浆、豆腐，也可以煮熟直接吃。','en','The king of plant protein — make soy milk or tofu, or simply cook and eat.','ko','식물성 단백질의 왕으로 두유, 두부를 만들거나 삶아서 바로 먹어요.') where slug='food-protein-beans-soybeans' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','高蛋白低脂，鸡胸适合快煎，鸡腿肉更嫩适合炖和烤。','en','High protein, low fat: breast for quick searing, thighs for juicier braises and roasts.','ko','고단백 저지방이에요. 가슴살은 빨리 굽고, 다릿살은 더 촉촉해 조림과 구이에 좋아요.') where slug='food-protein-chicken' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','每周吃两次鱼，优先选富含 Omega-3 的','en','Fish twice a week — favour the omega-3-rich ones','ko','일주일에 두 번 생선, 오메가3가 많은 것 위주로') where slug='food-protein-fish' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','肉质洁白细嫩、脂肪低，清蒸、煎或煮汤都不腥。','en','White, flaky and lean — steam, pan-fry or add to soup.','ko','살이 하얗고 부드러우며 지방이 적어 찜, 구이, 탕에 좋아요.') where slug='food-protein-fish-cod' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','富含Omega-3，韩式烤青花鱼只需撒点盐就很香。','en','Rich in omega-3; Korean grilled mackerel needs nothing but a little salt.','ko','오메가3가 풍부해요. 고등어구이는 소금만 살짝 뿌려도 고소해요.') where slug='food-protein-fish-mackerel' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','里脊快炒、五花慢炖、前腿肉做炖菜和饺子馅，按做法选部位。','en','Loin for stir-fries, belly for slow braises, shoulder for stews and dumplings.','ko','안심은 볶음, 삼겹살은 조림, 앞다리살은 찌개와 만두소에 좋아요.') where slug='food-protein-pork' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','0 糖调味：酿造、天然、香料优先','en','Zero-sugar seasoning: brewed, natural and spice-first','ko','무설탕 양념: 양조, 천연, 향신료 우선') where slug='food-season' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','认准酿造、无添加糖','en','Look for naturally brewed, no added sugar','ko','양조·무첨가당 제품을 고르세요') where slug='food-season-basics' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','认准配料只有大豆、小麦、盐和水的酿造酱油，不含添加糖。','en','Choose naturally brewed soy sauce made only from soybeans, wheat, salt and water — no added sugar.','ko','대두, 밀, 소금, 물만 들어간 양조간장을 고르세요. 설탕이 없어요.') where slug='food-season-basics-brewed-soy-sauce' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','去腥增香，选不含添加糖的料酒或清酒，用量少即可。','en','Removes fishiness and adds aroma — pick a cooking wine or sake with no added sugar.','ko','잡내를 없애고 향을 더해요. 설탕이 없는 맛술이나 청주를 조금만 쓰세요.') where slug='food-season-basics-cooking-wine' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','阿洛酮糖、罗汉果糖、赤藓糖醇都能代替白糖，各有适合的用法。','en','Allulose, monk fruit and erythritol can all replace sugar, each suiting different uses.','ko','알룰로스, 나한과, 에리스리톨 모두 설탕 대신 쓸 수 있고 용도가 조금씩 달라요.') where slug='food-season-basics-sugar-free-sweetener' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','一点醋就能让菜更鲜、减少用盐，选纯粮酿造、无添加糖的。','en','A splash brightens dishes so you need less salt; pick grain-brewed vinegar with no added sugar.','ko','식초 조금이면 맛이 살아 소금을 줄일 수 있어요. 양조식초를 고르세요.') where slug='food-season-basics-vinegar' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','新鲜香草出锅前放，干香草早点下锅','en','Fresh herbs at the end, dried herbs early','ko','생허브는 마지막에, 말린 허브는 일찍 넣어요') where slug='food-season-herbs' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','甜罗勒香气清新，做青酱、配番茄和马苏里拉最经典。','en','Fresh and sweet-scented — classic in pesto and with tomato and mozzarella.','ko','향이 상큼해 페스토, 토마토·모차렐라와 가장 잘 어울려요.') where slug='food-season-herbs-basil' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','香气独特，越南、墨西哥和中式凉拌都少不了，出锅前再撒。','en','Distinctive and bright — essential in Vietnamese, Mexican and Chinese dishes; add at the end.','ko','향이 독특해 베트남, 멕시코, 중식 무침에 빠지지 않아요. 마지막에 올리세요.') where slug='food-season-herbs-cilantro' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','意式和墨西哥菜的灵魂香草，干的比新鲜的味道更浓。','en','The signature herb of Italian and Mexican cooking — dried is even stronger than fresh.','ko','이탈리아, 멕시코 요리의 핵심 허브로 말린 것이 생잎보다 향이 진해요.') where slug='food-season-herbs-oregano' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','清新提色，切碎撒在汤、沙拉和烤肉上，富含维生素K。','en','Fresh and bright — chop over soups, salads and roasts; rich in vitamin K.','ko','상큼하고 색감을 살려요. 다져서 수프, 샐러드, 구이에 뿌리세요.') where slug='food-season-herbs-parsley' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','香料够足，盐和糖自然就能少放','en','Enough spice means less salt and sugar','ko','향신료가 충분하면 소금과 설탕을 줄일 수 있어요') where slug='food-season-spices' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','温暖的烟熏香，烤肉、炒羊肉和墨西哥菜都离不开。','en','Warm and smoky — essential for grilled meats, cumin lamb and Mexican dishes.','ko','따뜻하고 스모키한 향으로 꼬치구이, 양고기, 멕시코 요리에 빠질 수 없어요.') where slug='food-season-spices-cumin' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','多种香料混合，一勺就能做咖喱，选不含糖和面粉的纯香料版。','en','A blend of spices for instant curry — choose a pure spice blend without sugar or flour.','ko','여러 향신료를 섞은 것으로 한 숟가락이면 카레가 돼요. 설탕·밀가루 없는 제품을 고르세요.') where slug='food-season-spices-curry-powder' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','颜色红亮、微甜不辣，烟熏红椒粉能给菜带来烧烤香。','en','Bright red and mild; smoked paprika adds a barbecue note.','ko','색이 붉고 맵지 않아요. 훈제 파프리카 가루는 바비큐 향을 더해요.') where slug='food-season-spices-paprika' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','按颜色吃，每天吃够五种颜色','en','Eat by colour — aim for five colours a day','ko','색깔별로 먹고 하루 다섯 가지 색을 채워요') where slug='food-veg' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','吸油又吸味，先烤或蒸再调味，用油更少。','en','Soaks up oil and flavour — roast or steam first, then season, to use less oil.','ko','기름과 양념을 잘 흡수해요. 먼저 굽거나 찐 뒤 양념하면 기름을 덜 써요.') where slug='food-veg-black-purple-eggplant' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','花青素丰富、颜色漂亮，切丝生吃或做酸菜都很脆。','en','Rich in anthocyanins and beautiful raw — shred for slaw or ferment for crunchy pickles.','ko','안토시아닌이 풍부하고 색이 예뻐요. 채 썰어 샐러드로 먹거나 절여도 아삭해요.') where slug='food-veg-black-purple-purple-cabbage' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','口感爽脆，富含膳食纤维，泡发后凉拌或快炒。','en','Crunchy and high in fibre — soak, then dress cold or stir-fry quickly.','ko','오독오독하고 식이섬유가 풍부해요. 불려서 무침이나 볶음에 써요.') where slug='food-veg-black-purple-wood-ear' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','清脆微辣、维生素C丰富，快炒、做馅都合适。','en','Crisp, mildly peppery and high in vitamin C — great in stir-fries and stuffings.','ko','아삭하고 비타민 C가 풍부해 볶음과 속 재료에 좋아요.') where slug='food-veg-green-green-pepper' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','天然的深红色，富含硝酸盐，烤着吃或打进奶昔。','en','Deep natural red and rich in nitrates — roast it or blend into smoothies.','ko','진한 붉은색에 질산염이 풍부해요. 구워 먹거나 스무디에 넣어요.') where slug='food-veg-red-beet' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','辣味来自辣椒素，少量就能提味，也能减少对盐的依赖。','en','Heat from capsaicin — a little adds punch and lets you use less salt.','ko','캡사이신의 매운맛이 조금만 넣어도 맛을 살려 소금을 줄여 줘요.') where slug='food-veg-red-chili' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','小巧脆辣，切片做沙拉或腌成快手泡菜。','en','Small, crisp and peppery — slice into salads or quick-pickle.','ko','작고 아삭하며 알싸해요. 얇게 썰어 샐러드나 피클로 먹어요.') where slug='food-veg-red-red-radish' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','自带鲜味，几乎零热量，炒、烤、煮汤都能替代部分肉。','en','Naturally savoury and almost calorie-free — can stand in for some meat in stir-fries, roasts and soups.','ko','감칠맛이 있고 칼로리가 거의 없어 볶음, 구이, 국에서 고기를 일부 대신해요.') where slug='food-veg-white-mushroom' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','做泡菜的主角，冬天煮汤、涮锅清甜又暖胃。','en','The star of kimchi — sweet and comforting in winter soups and hot pots.','ko','김치의 주인공이고 겨울 국과 전골에 넣으면 달큰하고 따뜻해요.') where slug='food-veg-white-napa-cabbage' and coalesce(blurb->>'zh','')='';
update ranking_nodes set blurb=jsonb_build_object('zh','炖汤清甜、生吃爽脆，还是韩式萝卜块泡菜的原料。','en','Sweet in soups, crisp raw, and the base of Korean kkakdugi.','ko','국에 넣으면 시원하고 생으로는 아삭하며 깍두기의 재료예요.') where slug='food-veg-white-radish' and coalesce(blurb->>'zh','')='';

-- 3) 食材表：没有就新建，有就补齐三语名/别名/过敏原
create temp table _lib on commit drop as select * from (values
  ('food-dairy-cheese-cheddar','cheddar cheese','Cheddar Cheese','切达奶酪','체다 치즈',array['cheddar','shredded cheddar','切达','체다']::text[],array['dairy']::text[]),
  ('food-dairy-cheese-cream-cheese','cream cheese','Cream Cheese','奶油奶酪','크림치즈',array['奶油芝士','奶酪奶油']::text[],array['dairy']::text[]),
  ('food-dairy-cheese-mozzarella','mozzarella','Mozzarella','马苏里拉奶酪','모차렐라 치즈',array['mozzarella cheese','shredded mozzarella','马苏里拉','马苏里拉芝士','모차렐라']::text[],array['dairy']::text[]),
  ('food-dairy-cheese-parmesan','parmesan cheese','Parmesan Cheese','帕玛森奶酪','파르메산 치즈',array['parmesan','parmigiano reggiano','帕玛森','帕尔马干酪','파마산']::text[],array['dairy']::text[]),
  ('food-dairy-kefir','kefir','Kefir','开菲尔','케피어',array['plain kefir','开菲尔酸奶','케피르']::text[],array['dairy']::text[]),
  ('food-dairy-yogurt','yogurt','Yogurt','酸奶','요거트',array['greek yogurt','plain yogurt','unsweetened yogurt','yoghurt','希腊酸奶','无糖酸奶','그릭요거트','요구르트']::text[],array['dairy']::text[]),
  ('food-fat-almond-butter','almond butter','Almond Butter','杏仁酱','아몬드 버터',array['杏仁黄油']::text[],array['nuts']::text[]),
  ('food-fat-almonds','almonds','Almonds','杏仁','아몬드',array['almond','巴旦木','扁桃仁']::text[],array['nuts']::text[]),
  ('food-fat-avocado-oil','avocado oil','Avocado Oil','牛油果油','아보카도 오일',array['鳄梨油','아보카도유']::text[],'{}'::text[]),
  ('food-fat-camellia-oil','camellia oil','Camellia Oil','山茶油','동백유',array['camellia seed oil','茶籽油','茶油']::text[],'{}'::text[]),
  ('food-fat-chia-seeds','chia seeds','Chia Seeds','奇亚籽','치아씨드',array['chia seed','chia','奇亞籽','치아시드']::text[],'{}'::text[]),
  ('food-fat-coconut-oil','coconut oil','Coconut Oil','椰子油','코코넛 오일',array['virgin coconut oil','初榨椰子油','코코넛오일']::text[],'{}'::text[]),
  ('food-fat-dark-chocolate','dark chocolate','Dark Chocolate','黑巧克力','다크 초콜릿',array['85% dark chocolate','dark chocolate chips','黑巧','다크초콜릿']::text[],'{}'::text[]),
  ('food-fat-flaxseed-oil','flaxseed oil','Flaxseed Oil','亚麻籽油','아마씨유',array['linseed oil','胡麻油','아마씨 오일']::text[],'{}'::text[]),
  ('food-fat-flaxseeds','flaxseeds','Flaxseeds','亚麻籽','아마씨',array['flaxseed','ground flaxseed','linseed','亚麻籽粉']::text[],'{}'::text[]),
  ('food-fat-ghee','ghee','Ghee','酥油','기버터',array['clarified butter','澄清黄油','ghee butter']::text[],array['dairy']::text[]),
  ('food-fat-hemp-seeds','hemp seeds','Hemp Seeds','大麻籽仁','햄프씨드',array['hemp hearts','火麻仁','햄프시드']::text[],'{}'::text[]),
  ('food-fat-macadamia','macadamia nuts','Macadamia Nuts','夏威夷果','마카다미아',array['macadamia','澳洲坚果']::text[],array['nuts']::text[]),
  ('food-fat-mixed-nuts','mixed nuts','Mixed Nuts','混合坚果','믹스 견과류',array['raw mixed nuts','nuts','坚果','견과류']::text[],array['nuts']::text[]),
  ('food-fat-olive-oil','extra-virgin olive oil','Extra-Virgin Olive Oil','特级初榨橄榄油','엑스트라 버진 올리브유',array['olive oil','evoo','extra virgin olive oil','橄榄油','初榨橄榄油','올리브유','올리브오일']::text[],'{}'::text[]),
  ('food-fat-peanut-butter','peanut butter','Peanut Butter','花生酱','땅콩버터',array['natural peanut butter','花生醬','땅콩 버터']::text[],array['peanut']::text[]),
  ('food-fat-perilla-oil','perilla oil','Perilla Oil','紫苏籽油','들기름',array['苏子油','紫苏油']::text[],'{}'::text[]),
  ('food-fat-pumpkin-seeds','pumpkin seeds','Pumpkin Seeds','南瓜籽','호박씨',array['pepitas','南瓜子']::text[],'{}'::text[]),
  ('food-fat-refined-olive-oil','refined olive oil','Refined Olive Oil','精炼橄榄油','정제 올리브유',array['light olive oil','pure olive oil']::text[],'{}'::text[]),
  ('food-fat-sesame-oil','sesame oil','Sesame Oil','芝麻油','참기름',array['toasted sesame oil','香油','麻油']::text[],array['sesame']::text[]),
  ('food-fat-walnut-oil','walnut oil','Walnut Oil','核桃油','호두 오일',array['호두기름']::text[],array['nuts']::text[]),
  ('food-fat-walnuts','walnuts','Walnuts','核桃','호두',array['walnut','核桃仁']::text[],array['nuts']::text[]),
  ('food-fruit-black-purple-black-grapes','black grapes','Black Grapes','黑提','검은 포도',array['黑葡萄','캠벨포도']::text[],'{}'::text[]),
  ('food-fruit-black-purple-blackberry','blackberries','Blackberries','黑莓','블랙베리',array['blackberry']::text[],'{}'::text[]),
  ('food-fruit-black-purple-blueberry','blueberries','Blueberries','蓝莓','블루베리',array['blueberry','frozen blueberries']::text[],'{}'::text[]),
  ('food-fruit-black-purple-dates','dates','Dates','椰枣','대추야자',array['medjool dates','date','蜜枣','데이츠']::text[],'{}'::text[]),
  ('food-fruit-black-purple-fig','figs','Figs','无花果','무화과',array['fig','fresh figs']::text[],'{}'::text[]),
  ('food-fruit-black-purple-mixed-berries','mixed berries','Mixed Berries','混合莓果','믹스 베리',array['frozen mixed berries','berries','莓果','베리']::text[],'{}'::text[]),
  ('food-fruit-black-purple-plum','plums','Plums','李子','자두',array['plum']::text[],'{}'::text[]),
  ('food-fruit-black-purple-raisins','raisins','Raisins','葡萄干','건포도',array['raisin']::text[],'{}'::text[]),
  ('food-fruit-green-avocado','avocado','Avocado','牛油果','아보카도',array['avocados','鳄梨']::text[],'{}'::text[]),
  ('food-fruit-green-green-grapes','green grapes','Green Grapes','青提','청포도',array['white grapes','绿葡萄']::text[],'{}'::text[]),
  ('food-fruit-green-kiwi','kiwi','Kiwi','猕猴桃','키위',array['kiwifruit','kiwis','奇异果']::text[],'{}'::text[]),
  ('food-fruit-green-shine-muscat','shine muscat','Shine Muscat','阳光玫瑰葡萄','샤인머스캣',array['阳光玫瑰','샤인 머스캣']::text[],'{}'::text[]),
  ('food-fruit-red-apple','apples','Apples','苹果','사과',array['apple']::text[],'{}'::text[]),
  ('food-fruit-red-applesauce','unsweetened applesauce','Unsweetened Applesauce','无糖苹果泥','무가당 사과 퓌레',array['applesauce','apple puree','苹果泥','사과퓌레']::text[],'{}'::text[]),
  ('food-fruit-red-blood-orange','blood oranges','Blood Oranges','血橙','블러드 오렌지',array['blood orange']::text[],'{}'::text[]),
  ('food-fruit-red-cherry','cherries','Cherries','樱桃','체리',array['cherry','tart cherries','车厘子']::text[],'{}'::text[]),
  ('food-fruit-red-goji','goji berries','Goji Berries','枸杞','구기자',array['goji','wolfberry','枸杞子']::text[],'{}'::text[]),
  ('food-fruit-red-pomegranate','pomegranate','Pomegranate','石榴','석류',array['pomegranate seeds','石榴籽']::text[],'{}'::text[]),
  ('food-fruit-red-raspberry','raspberries','Raspberries','树莓','라즈베리',array['raspberry','覆盆子']::text[],'{}'::text[]),
  ('food-fruit-red-seedless-red-grapes','seedless red grapes','Seedless Red Grapes','无籽红提','씨 없는 적포도',array['red grapes','红提','红葡萄','적포도']::text[],'{}'::text[]),
  ('food-fruit-red-strawberry','strawberries','Strawberries','草莓','딸기',array['strawberry']::text[],'{}'::text[]),
  ('food-fruit-red-watermelon','watermelon','Watermelon','西瓜','수박','{}'::text[],'{}'::text[]),
  ('food-fruit-white-coconut-water','coconut water','Coconut Water','椰子水','코코넛 워터',array['椰青水','코코넛워터']::text[],'{}'::text[]),
  ('food-fruit-white-lychee','lychees','Lychees','荔枝','리치',array['lychee','litchi']::text[],'{}'::text[]),
  ('food-fruit-white-mangosteen','mangosteen','Mangosteen','山竹','망고스틴',array['mangosteens']::text[],'{}'::text[]),
  ('food-fruit-white-pear','pears','Pears','梨','배',array['pear','korean pear','asian pear','雪梨','韩国梨']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-banana','bananas','Bananas','香蕉','바나나',array['banana','ripe banana']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-cantaloupe','cantaloupe','Cantaloupe','哈密瓜','멜론',array['melon','muskmelon','甜瓜']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-golden-melon','korean melon','Korean Melon','黄金瓜','참외',array['golden melon','香瓜']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-grapefruit','grapefruit','Grapefruit','西柚','자몽',array['葡萄柚']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-lemon','lemon','Lemon','柠檬','레몬',array['lemons','lemon juice','lemon zest','柠檬汁','柠檬皮','레몬즙']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-mandarin','mandarins','Mandarins','橘子','귤',array['mandarin','tangerine','clementine','桔子','柑橘']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-mango','mango','Mango','芒果','망고',array['mangoes','frozen mango']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-orange','oranges','Oranges','橙子','오렌지',array['orange','orange juice','橙汁','橙']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-papaya','papaya','Papaya','木瓜','파파야',array['番木瓜']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-peach','peaches','Peaches','桃子','복숭아',array['peach','桃','水蜜桃']::text[],'{}'::text[]),
  ('food-fruit-yellow-orange-pineapple','pineapple','Pineapple','菠萝','파인애플',array['凤梨']::text[],'{}'::text[]),
  ('food-grain-buckwheat-noodles','buckwheat noodles','Buckwheat Noodles','荞麦面','메밀국수',array['soba','soba noodles','메밀면','소바']::text[],'{}'::text[]),
  ('food-grain-corn','corn','Corn','玉米','옥수수',array['sweet corn','corn kernels','玉米粒','옥수수알']::text[],'{}'::text[]),
  ('food-grain-konjac-noodles','konjac noodles','Konjac Noodles','魔芋面','곤약면',array['shirataki','shirataki noodles','魔芋丝','곤약']::text[],'{}'::text[]),
  ('food-grain-pasta','pasta','Pasta','意面','파스타',array['spaghetti','penne','fusilli','意大利面','스파게티']::text[],array['gluten']::text[]),
  ('food-grain-popcorn','popcorn','Popcorn','爆米花','팝콘',array['air-popped popcorn','popcorn kernels']::text[],'{}'::text[]),
  ('food-grain-quinoa','quinoa','Quinoa','藜麦','퀴노아','{}'::text[],'{}'::text[]),
  ('food-grain-rice-black-rice','black rice','Black Rice','黑米','흑미',array['紫米']::text[],'{}'::text[]),
  ('food-grain-rice-brown-rice','brown rice','Brown Rice','糙米','현미','{}'::text[],'{}'::text[]),
  ('food-grain-rice-cakes','korean rice cakes','Korean Rice Cakes','年糕','떡',array['rice cakes','tteok','tteokbokki rice cakes','炒年糕','떡볶이떡','가래떡']::text[],'{}'::text[]),
  ('food-grain-rice-glutinous-rice','glutinous rice','Glutinous Rice','糯米','찹쌀',array['sticky rice','sweet rice','江米']::text[],'{}'::text[]),
  ('food-grain-rice-mixed-grains','mixed grains','Mixed Grains','杂粮米','잡곡',array['multigrain rice','mixed grain rice','杂粮','五谷米','잡곡밥']::text[],'{}'::text[]),
  ('food-grain-rice-white-rice','rice','Rice','大米','쌀',array['white rice','cooked rice','steamed rice','short-grain rice','米饭','白米','白米饭','米','밥','백미','쌀밥']::text[],'{}'::text[]),
  ('food-grain-sweet-potato','sweet potatoes','Sweet Potatoes','红薯','고구마',array['sweet potato','地瓜','番薯']::text[],'{}'::text[]),
  ('food-grain-whole-wheat-bread','whole-wheat bread','Whole-Wheat Bread','全麦面包','통밀빵',array['whole wheat bread','wholegrain bread','whole grain bread','全麦吐司','통밀 식빵']::text[],array['gluten']::text[]),
  ('food-protein-beans-chickpeas','chickpeas','Chickpeas','鹰嘴豆','병아리콩',array['chickpea','garbanzo beans']::text[],'{}'::text[]),
  ('food-protein-beans-edamame','edamame','Edamame','毛豆','풋콩',array['shelled edamame','毛豆仁','에다마메']::text[],array['soy']::text[]),
  ('food-protein-beans-green-peas','green peas','Green Peas','豌豆','완두콩',array['peas','frozen peas','青豆']::text[],'{}'::text[]),
  ('food-protein-beans-hummus','hummus','Hummus','鹰嘴豆泥','후무스',array['houmous']::text[],array['sesame']::text[]),
  ('food-protein-beans-lentils','lentils','Lentils','小扁豆','렌틸콩',array['red lentils','green lentils','扁豆','兵豆']::text[],'{}'::text[]),
  ('food-protein-beans-mung-bean-sprouts','mung bean sprouts','Mung Bean Sprouts','绿豆芽','숙주나물',array['bean sprouts','豆芽','숙주']::text[],'{}'::text[]),
  ('food-protein-beans-mung-beans','mung beans','Mung Beans','绿豆','녹두',array['mung bean']::text[],'{}'::text[]),
  ('food-protein-beans-natto','natto','Natto','纳豆','낫토','{}'::text[],array['soy']::text[]),
  ('food-protein-beans-red-beans','red beans','Red Beans','红豆','팥',array['adzuki beans','azuki beans','赤小豆','红小豆']::text[],'{}'::text[]),
  ('food-protein-beans-snow-peas','snow peas','Snow Peas','荷兰豆','완두콩깍지',array['sugar snap peas','snap peas','甜豆','스냅피']::text[],'{}'::text[]),
  ('food-protein-beans-soybean-sprouts','soybean sprouts','Soybean Sprouts','黄豆芽','콩나물',array['soy bean sprouts']::text[],array['soy']::text[]),
  ('food-protein-beans-soybeans','soybeans','Soybeans','黄豆','대두',array['soybean','dried soybeans','大豆','메주콩','백태']::text[],array['soy']::text[]),
  ('food-protein-beans-tempeh','tempeh','Tempeh','天贝','템페','{}'::text[],array['soy']::text[]),
  ('food-protein-beef','beef','Beef','牛肉','소고기','{}'::text[],array['meat']::text[]),
  ('food-protein-beef-jerky','beef jerky','Beef Jerky','牛肉干','육포',array['sugar-free beef jerky']::text[],array['meat']::text[]),
  ('food-protein-bone-broth','bone broth','Bone Broth','骨汤','사골 육수',array['beef bone broth','chicken bone broth','骨头汤','사골국물']::text[],array['meat']::text[]),
  ('food-protein-chicken','chicken','Chicken','鸡肉','닭고기','{}'::text[],array['meat']::text[]),
  ('food-protein-eggs','eggs','Eggs','鸡蛋','달걀',array['egg','large eggs','whole eggs','蛋','鸡蛋液','계란']::text[],array['egg']::text[]),
  ('food-protein-fish-cod','cod','Cod','鳕鱼','대구',array['cod fillet','cod fillets','鳕鱼块','대구살']::text[],array['fish']::text[]),
  ('food-protein-fish-mackerel','mackerel','Mackerel','青花鱼','고등어',array['鲭鱼','鲐鱼']::text[],array['fish']::text[]),
  ('food-protein-fish-salmon','salmon','Salmon','三文鱼','연어',array['salmon fillet','salmon fillets','鲑鱼','연어살']::text[],array['fish']::text[]),
  ('food-protein-fish-sardine','sardines','Sardines','沙丁鱼','정어리',array['sardine','canned sardines']::text[],array['fish']::text[]),
  ('food-protein-fish-tuna','tuna','Tuna','金枪鱼','참치',array['canned tuna','tuna in water','吞拿鱼','참치캔']::text[],array['fish']::text[]),
  ('food-protein-pork','pork','Pork','猪肉','돼지고기','{}'::text[],array['meat']::text[]),
  ('food-protein-shrimp','shrimp','Shrimp','虾仁','새우',array['prawns','peeled shrimp','虾','冻虾仁','새우살','칵테일새우']::text[],array['shellfish']::text[]),
  ('food-protein-tofu','tofu','Tofu','豆腐','두부',array['firm tofu','soft tofu','silken tofu','北豆腐','嫩豆腐','부침두부','순두부']::text[],array['soy']::text[]),
  ('food-protein-turkey','turkey breast','Turkey Breast','火鸡胸肉','칠면조 가슴살',array['turkey','火鸡肉']::text[],array['meat']::text[]),
  ('food-season-basics-allulose','allulose','Allulose','阿洛酮糖','알룰로스','{}'::text[],'{}'::text[]),
  ('food-season-basics-balsamic','balsamic vinegar','Balsamic Vinegar','意大利黑醋','발사믹 식초',array['aged balsamic vinegar','balsamic','陈年黑醋','香醋','발사믹']::text[],'{}'::text[]),
  ('food-season-basics-brewed-soy-sauce','brewed soy sauce','Brewed Soy Sauce','酿造酱油','양조간장','{}'::text[],array['soy','gluten']::text[]),
  ('food-season-basics-cooking-wine','cooking wine','Cooking Wine','料酒','맛술','{}'::text[],array['gluten']::text[]),
  ('food-season-basics-erythritol','erythritol','Erythritol','赤藓糖醇','에리스리톨','{}'::text[],'{}'::text[]),
  ('food-season-basics-miso','miso','Miso','味噌','된장',array['miso paste','white miso','doenjang','大酱','일본 된장']::text[],array['soy']::text[]),
  ('food-season-basics-monk-fruit','monk fruit sweetener','Monk Fruit Sweetener','罗汉果糖','나한과 감미료',array['monk fruit','monk fruit extract','罗汉果甜苷','나한과']::text[],'{}'::text[]),
  ('food-season-basics-nutritional-yeast','nutritional yeast','Nutritional Yeast','营养酵母','뉴트리셔널 이스트',array['nooch','营养酵母片','영양효모']::text[],'{}'::text[]),
  ('food-season-basics-sugar-free-sweetener','sugar-free sweetener','Sugar-Free Sweetener','代糖','무설탕 감미료',array['sweetener','sugar substitute','sugar-free syrup','无糖糖浆','代糖糖浆','대체당']::text[],'{}'::text[]),
  ('food-season-basics-vinegar','vinegar','Vinegar','醋','식초',array['rice vinegar','apple cider vinegar','white vinegar','米醋','陈醋','苹果醋','현미식초','사과식초']::text[],'{}'::text[]),
  ('food-season-herbs-basil','basil','Basil','罗勒','바질',array['fresh basil','basil leaves','九层塔','罗勒叶']::text[],'{}'::text[]),
  ('food-season-herbs-chamomile','chamomile tea','Chamomile Tea','洋甘菊茶','캐모마일 차',array['chamomile','洋甘菊']::text[],'{}'::text[]),
  ('food-season-herbs-cilantro','cilantro','Cilantro','香菜','고수',array['coriander leaves','fresh coriander','芫荽','고수잎']::text[],'{}'::text[]),
  ('food-season-herbs-matcha','matcha','Matcha','抹茶','말차',array['matcha powder','green tea','绿茶','抹茶粉','녹차']::text[],'{}'::text[]),
  ('food-season-herbs-oregano','oregano','Oregano','牛至','오레가노',array['dried oregano','牛至叶','말린 오레가노']::text[],'{}'::text[]),
  ('food-season-herbs-parsley','parsley','Parsley','欧芹','파슬리',array['fresh parsley','flat-leaf parsley','香芹','荷兰芹']::text[],'{}'::text[]),
  ('food-season-herbs-rosemary','rosemary','Rosemary','迷迭香','로즈메리',array['fresh rosemary','rosemary sprig']::text[],'{}'::text[]),
  ('food-season-spices-cinnamon','cinnamon','Cinnamon','肉桂','시나몬',array['ground cinnamon','cinnamon stick','肉桂粉','桂皮','계피']::text[],'{}'::text[]),
  ('food-season-spices-cumin','cumin','Cumin','孜然','커민',array['ground cumin','cumin seeds','孜然粉','커민 가루']::text[],'{}'::text[]),
  ('food-season-spices-curry-powder','curry powder','Curry Powder','咖喱粉','카레 가루',array['curry','咖喱','카레가루']::text[],'{}'::text[]),
  ('food-season-spices-paprika','paprika','Paprika','红椒粉','파프리카 가루',array['smoked paprika','sweet paprika','甜椒粉','烟熏红椒粉','파프리카 파우더']::text[],'{}'::text[]),
  ('food-season-spices-pepper','black pepper','Black Pepper','黑胡椒','후추','{}'::text[],'{}'::text[]),
  ('food-season-spices-turmeric','turmeric','Turmeric','姜黄','강황',array['ground turmeric','turmeric powder','姜黄粉','강황가루']::text[],'{}'::text[]),
  ('food-season-spices-vanilla','vanilla','Vanilla','香草','바닐라',array['vanilla bean','vanilla extract','香草荚','香草精','바닐라빈','바닐라 익스트랙']::text[],'{}'::text[]),
  ('food-veg-black-purple-eggplant','eggplant','Eggplant','茄子','가지',array['eggplants','aubergine']::text[],'{}'::text[]),
  ('food-veg-black-purple-kelp','kelp','Kelp','海带','다시마',array['kombu','dried kelp','昆布']::text[],'{}'::text[]),
  ('food-veg-black-purple-laver','laver','Laver','海苔','김',array['nori','seaweed sheets','roasted seaweed','紫菜','海苔片','조미김']::text[],'{}'::text[]),
  ('food-veg-black-purple-purple-cabbage','red cabbage','Red Cabbage','紫甘蓝','적양배추',array['purple cabbage','紫椰菜']::text[],'{}'::text[]),
  ('food-veg-black-purple-shiitake','shiitake mushrooms','Shiitake Mushrooms','香菇','표고버섯',array['shiitake','dried shiitake','冬菇','干香菇','표고']::text[],'{}'::text[]),
  ('food-veg-black-purple-wood-ear','wood ear mushrooms','Wood Ear Mushrooms','黑木耳','목이버섯',array['wood ear','black fungus','木耳','목이']::text[],'{}'::text[]),
  ('food-veg-green-asparagus','asparagus','Asparagus','芦笋','아스파라거스','{}'::text[],'{}'::text[]),
  ('food-veg-green-celery','celery','Celery','西芹','셀러리',array['celery stalks','芹菜']::text[],'{}'::text[]),
  ('food-veg-green-cucumber','cucumber','Cucumber','黄瓜','오이',array['cucumbers']::text[],'{}'::text[]),
  ('food-veg-green-green-pepper','green bell pepper','Green Bell Pepper','青椒','피망',array['green pepper','green peppers','柿子椒','청피망']::text[],'{}'::text[]),
  ('food-veg-green-spinach','spinach','Spinach','菠菜','시금치',array['baby spinach','嫩菠菜']::text[],'{}'::text[]),
  ('food-veg-green-zucchini','zucchini','Zucchini','西葫芦','애호박',array['courgette','zucchinis','角瓜','주키니']::text[],'{}'::text[]),
  ('food-veg-red-beet','beets','Beets','甜菜根','비트',array['beet','beetroot','甜菜','红菜头']::text[],'{}'::text[]),
  ('food-veg-red-cherry-tomato','cherry tomatoes','Cherry Tomatoes','圣女果','방울토마토',array['cherry tomato','grape tomatoes','小番茄','小西红柿']::text[],'{}'::text[]),
  ('food-veg-red-chili','chili peppers','Chili Peppers','辣椒','고추',array['chili','chilies','red chili','fresh chili','bird''s eye chili','小米辣','红辣椒','청양고추','홍고추']::text[],'{}'::text[]),
  ('food-veg-red-kimchi','kimchi','Kimchi','泡菜','김치',array['napa cabbage kimchi','韩国泡菜','辣白菜','배추김치']::text[],array['fish']::text[]),
  ('food-veg-red-red-pepper','red bell pepper','Red Bell Pepper','红彩椒','빨간 파프리카',array['red pepper','red peppers','红甜椒','빨강 파프리카']::text[],'{}'::text[]),
  ('food-veg-red-red-radish','red radishes','Red Radishes','樱桃萝卜','래디시',array['radishes','radish (red)','小萝卜']::text[],'{}'::text[]),
  ('food-veg-red-tomato','tomatoes','Tomatoes','番茄','토마토',array['tomato','西红柿']::text[],'{}'::text[]),
  ('food-veg-white-cauliflower','cauliflower','Cauliflower','菜花','콜리플라워',array['cauliflower rice','花椰菜','花菜','菜花米']::text[],'{}'::text[]),
  ('food-veg-white-mushroom','mushrooms','Mushrooms','蘑菇','버섯',array['mushroom','button mushrooms','white mushrooms','口蘑','白蘑菇','양송이','양송이버섯']::text[],'{}'::text[]),
  ('food-veg-white-napa-cabbage','napa cabbage','Napa Cabbage','白菜','배추',array['chinese cabbage','大白菜','알배추']::text[],'{}'::text[]),
  ('food-veg-white-radish','korean radish','Korean Radish','白萝卜','무',array['daikon','white radish','radish','萝卜','무우']::text[],'{}'::text[]),
  ('food-veg-white-sauerkraut','sauerkraut','Sauerkraut','德国酸菜','사워크라우트',array['酸菜']::text[],'{}'::text[]),
  ('food-veg-yellow-orange-pumpkin','pumpkin','Pumpkin','南瓜','단호박',array['kabocha','kabocha squash','贝贝南瓜','호박']::text[],'{}'::text[]),
  ('food-veg-yellow-orange-yellow-pepper','yellow bell pepper','Yellow Bell Pepper','黄彩椒','노란 파프리카',array['yellow pepper','yellow peppers','黄甜椒']::text[],'{}'::text[])
) as v(slug,key,en,zh,ko,aliases,allergens);

insert into ingredients (name_key, name, aliases, allergens)
select distinct on (key) key, jsonb_build_object('en',en,'zh',zh,'ko',ko), aliases, allergens from _lib
on conflict (name_key) do update set
  name = ingredients.name || excluded.name,
  aliases = array(select distinct x from unnest(coalesce(ingredients.aliases,'{}') || excluded.aliases) x where x <> ''),
  allergens = array(select distinct x from unnest(coalesce(ingredients.allergens,'{}') || excluded.allergens) x);

-- 4) 把每个食材节点连到食材表（已连的不动）
update ranking_nodes r
set ingredient_id = coalesce(i.merged_into, i.id)
from _lib v join ingredients i on i.name_key = v.key
where r.slug = v.slug and r.ingredient_id is null;

commit;

-- 检查：下面三个数字越小越好（只剩大类节点没照片是正常的）
select
  count(*) filter (where image_url is null and slug not in (select distinct p.slug from ranking_nodes p join ranking_nodes c on c.parent_id=p.id)) as 叶子缺照片,
  count(*) filter (where coalesce(blurb->>'zh','')='') as 缺简介,
  count(*) filter (where ingredient_id is null and slug not in (select distinct p.slug from ranking_nodes p join ranking_nodes c on c.parent_id=p.id)) as 叶子未关联食材
from ranking_nodes where domain='food' and slug<>'food';
