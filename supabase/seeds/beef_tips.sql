-- 牛肉：怎么挑 / 怎么保存（三语）
update ranking_nodes set tips = jsonb_build_object(
  'choose', jsonb_build_object(
    'zh', E'**颜色**：鲜红或樱桃红、有光泽；表面发暗发褐、发灰或有黏液的不要。\n**脂肪**：雪白或奶白色为佳，发黄说明牛龄大或存放久。\n**手感**：按下去能很快回弹、不渗水；回弹慢、盒底血水多的不新鲜。\n**按做法选部位**：炖煮选带筋带胶质的（牛腩、牛腱），快炒、煎烤选纹理细、油花均匀的（里脊、眼肉、西冷）。\n**看标签**：韩国超市认准等级（1++ / 1+ / 1）和包装日期，进口牛肉看产地和冷冻/冷藏标识。',
    'en', E'**Colour**: bright red to cherry red with a sheen; skip meat that looks dull brown, grey or slimy.\n**Fat**: white to creamy white is best; yellow fat means an older animal or long storage.\n**Touch**: it should spring back quickly with no weeping; slow spring-back or a pool of liquid in the tray means it isn''t fresh.\n**Choose the cut for the method**: for braises pick cuts with sinew and collagen (brisket, shank); for stir-fries and steaks pick fine-grained, evenly marbled cuts (tenderloin, ribeye, striploin).\n**Read the label**: in Korean supermarkets check the grade (1++ / 1+ / 1) and pack date; for imported beef check origin and chilled/frozen marking.',
    'ko', E'**색**: 선홍색이나 체리빛으로 윤기가 있어야 해요. 거무스름하거나 회색빛, 끈적임이 있으면 피하세요.\n**지방**: 하얗거나 우윳빛이 좋아요. 노란 지방은 나이 든 소이거나 오래 보관된 거예요.\n**탄력**: 눌렀을 때 바로 올라오고 물이 배지 않아야 해요. 탄력이 느리고 핏물이 많이 고였으면 신선하지 않아요.\n**요리에 맞는 부위**: 찜·국에는 힘줄과 콜라겐이 있는 부위(양지, 사태), 볶음·구이에는 결이 곱고 마블링이 고른 부위(안심, 꽃등심, 채끝)를 고르세요.\n**라벨 확인**: 한우는 등급(1++ / 1+ / 1)과 포장일, 수입육은 원산지와 냉장·냉동 표시를 확인하세요.'
  ),
  'store', jsonb_build_object(
    'zh', E'**冷藏**：0–4℃ 存放，整块 3–4 天内吃完，肉馅和薄片 1–2 天内吃完。\n**冷冻**：按一次的用量分装，挤出空气密封，写上日期；−18℃ 可存 3–6 个月。\n**解冻**：提前一晚放冷藏室慢慢解冻，或连袋泡冷水（每 30 分钟换一次水）；不要放在室温下解冻。\n**解冻后**：尽快烹饪，不要再次冷冻。\n**腌好的牛肉**：冷藏 1–2 天内吃完，也可以腌好后直接冷冻。',
    'en', E'**Fridge**: keep at 0–4°C; use whole cuts within 3–4 days, mince and thin slices within 1–2 days.\n**Freezer**: portion into single-meal bags, press out the air, seal and date; keeps 3–6 months at −18°C.\n**Thawing**: thaw overnight in the fridge, or sealed in cold water (change it every 30 minutes) — never on the counter.\n**After thawing**: cook soon and don''t refreeze.\n**Marinated beef**: use within 1–2 days in the fridge, or freeze it in the marinade.',
    'ko', E'**냉장**: 0–4℃에서 덩어리는 3–4일, 다짐육과 얇은 슬라이스는 1–2일 안에 드세요.\n**냉동**: 한 번 먹을 양씩 나눠 공기를 빼고 밀봉한 뒤 날짜를 적어 두세요. −18℃에서 3–6개월 보관할 수 있어요.\n**해동**: 전날 밤 냉장실에서 천천히 해동하거나, 봉지째 찬물에 담가 30분마다 물을 갈아 주세요. 실온 해동은 피하세요.\n**해동 후**: 바로 조리하고 다시 얼리지 마세요.\n**양념한 소고기**: 냉장 1–2일 안에 먹거나, 양념한 상태로 바로 냉동해도 좋아요.'
  )
) where slug = 'food-protein-beef';

select slug, tips->'choose'->>'zh' as 怎么挑 from ranking_nodes where slug = 'food-protein-beef';
