-- 牛肉：部位推荐移到「怎么用」，简介改成一句话，「怎么挑」去掉和「怎么用」重复的一条
update ranking_nodes set
  blurb = jsonb_build_object('zh','优质蛋白、铁和锌的好来源。不同部位肉质差别很大，选对部位，做法就成功了一半。','en','A great source of quality protein, iron and zinc. Different cuts vary hugely, so picking the right cut is half the recipe.','ko','양질의 단백질과 철분, 아연이 풍부해요. 부위마다 육질이 크게 달라서, 부위만 잘 골라도 요리의 절반은 성공이에요.'),
  tips = jsonb_set(coalesce(tips,'{}'::jsonb), '{use}', jsonb_build_object('zh','![](https://gpuppqxauriliwdnggzn.supabase.co/storage/v1/object/public/media/3b70d9d7-ab10-4475-9e6b-6d0292e8eb69/categories/7dbad65d-4784-4876-b097-2754bee5ccc7.png)
**清炖 / 煲汤：**推荐牛腩、牛腱子、牛肋条、牛尾。这些部位筋肉相连且富含胶质，耐炖煮，越炖越软糯，熬出的汤头浓郁香醇。
**红烧 / 焖煮：**推荐牛腩（坑腩、爽腩）、牛肋条、牛筋。肥瘦相间且带筋膜，吸味能力强，慢火焖煮后入口即化。
**卤制 / 酱牛肉：**推荐牛腱子（尤其是金钱腱）、牛肚。瘦肉紧实、筋络分布均匀，卤熟放凉后切片不散，口感弹牙。
**快炒 / 滑炒：**推荐牛里脊（菲力）、牛上脑、吊龙。纤维细腻、几乎无筋，大火快炒不易老，口感滑嫩。
**火锅 / 涮煮：**推荐肥牛（牛胸腹肉/牛五花）、匙仁、吊龙。油脂与瘦肉层层相间，薄切后涮烫几秒即熟，香嫩不柴。
**煎烤 / 牛排：**推荐肉眼（肋眼）、西冷（外脊）、菲力（里脊）。肉质厚实鲜嫩，大理石花纹（油花）丰富，适合高温快煎锁汁。
**烤肉 / 炙烤：**推荐牛五花、牛舌、横膈膜、牛小排。油脂充足，炭火烤制时脂肪融化能激发出浓郁焦香。
**绞肉 / 肉馅：**推荐牛肩肉、牛后腿肉、牛胸肉。性价比高，可按约 7:3 或 8:2 的瘦肥比例搭配，做饺子、丸子或肉酱多汁不干。','en','![](https://gpuppqxauriliwdnggzn.supabase.co/storage/v1/object/public/media/3b70d9d7-ab10-4475-9e6b-6d0292e8eb69/categories/c7edec8f-c668-4b15-bfc6-573f5cd49701.png)
**Clear Soup / Simmering:** Brisket, Shank, Finger Meat / Intercostal, Oxtail. Rich in connective tissue and collagen, these cuts hold up to long simmering, becoming tender and yielding a rich, flavorful broth.
**Braising / Stewing:** Brisket, Finger Meat, Tendon. Well-marbled with fat and connective tissue, they absorb seasonings deeply and become melt-in-your-mouth tender after slow braising.
**Soy-Braised / Cold Sliced:** Beef Shank (especially Heel Muscle), Tripe. Lean and dense with evenly distributed tendons; holds its shape nicely when sliced cold and offers a bouncy texture.
**Stir-Frying:** Tenderloin / Filet, Chuck Eye Roll, Striploin. Fine-grained and virtually tendon-free, staying tender and juicy under high-heat quick cooking.
**Hot Pot / Shabu-Shabu:** Short Plate, Blade / Chuck Tender, Striploin. Alternating layers of lean meat and fat; cooks in seconds when thinly sliced without drying out.
**Pan-Searing / Steak:** Ribeye, Striploin / Sirloin, Tenderloin / Filet. Thick, tender cuts with rich marbling, ideal for high-heat searing to lock in juices.
**BBQ / Grilling:** Short Plate / Beef Belly, Tongue, Skirt Meat, Short Ribs. High fat content melts over charcoal, creating a smoky, aromatic crust.
**Ground Beef / Mincing:** Chuck / Shoulder, Round, Brisket. Cost-effective and best blended at a 70:30 or 80:20 lean-to-fat ratio for juicy dumplings, meatballs, or meat sauce.','ko','![](https://gpuppqxauriliwdnggzn.supabase.co/storage/v1/object/public/media/3b70d9d7-ab10-4475-9e6b-6d0292e8eb69/categories/3deb2ca4-2284-45c1-ae3f-789a4baa5f4b.png)
**맑은 탕 / 국거리:** 양지, 사태, 갈비살/늑간살, 소꼬리. 힘줄과 콜라겐이 풍부해 오래 끓일수록 부드러워지며, 깊고 진한 육수가 우러납니다.
**조림 / 찜:** 양지, 갈비살, 스지/소힘줄. 살코기와 지방, 힘줄이 어우러져 양념이 잘 배고 약불에서 푹 끓이면 입에서 살살 녹습니다.
**장조림 / 수육:** 사태(특히 아롱사태), 소양/곱창. 살코기가 단단하고 힘줄이 고르게 박혀 있어 익힌 뒤 식혀서 썰어도 부서지지 않고 쫄깃합니다.
**볶음 요리:** 안심, 목심/윗등심, 살치/등심. 육질이 부드럽고 힘줄이 거의 없어 센 불에 빠르게 볶아도 질겨지지 않습니다.
**훠궈 / 샤브샤브:** 우삼겹, 부채살, 등심. 살코기와 지방이 층층이 있어 얇게 썰어 살짝 데쳐 먹으면 부드럽고 고소합니다.
**스테이크 / 구이:** 꽃등심/립아이, 채끝등심, 안심. 마블링이 풍부하고 두툼해 센 불에 빠르게 구워 육즙을 가두기 좋습니다.
**바비큐 / 직화구이:** 우삼겹, 우설, 토시살/안창살, 소갈비. 지방이 충분해 숯불에 구우면 기름이 녹아내리며 진한 불향을 냅니다.
**다짐육 / 만두소:** 앞다리살, 우둔살/설도, 양지. 가성비가 좋으며 살코기와 지방을 약 7:3 또는 8:2 비율로 섞으면 만두나 미트볼을 만들 때 촉촉합니다.'))
where slug = 'food-protein-beef';

-- 「怎么挑」里删掉「按做法选部位」那一行（三种语言）
update ranking_nodes set tips = jsonb_set(tips, '{choose}', (
  select jsonb_object_agg(k, regexp_replace(v, E'\\n?\\*\\*(按做法选部位|Choose the cut for the method|요리에 맞는 부위)\\*\\*[^\\n]*', '', 'g'))
  from jsonb_each_text(tips->'choose') as e(k, v)))
where slug = 'food-protein-beef' and tips ? 'choose';

select blurb->>'zh' as 简介, tips->'use'->>'zh' as 怎么用, tips->'choose'->>'zh' as 怎么挑 from ranking_nodes where slug = 'food-protein-beef';
