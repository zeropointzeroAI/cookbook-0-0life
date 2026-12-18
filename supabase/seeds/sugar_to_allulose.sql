-- 所有菜谱：代糖 / 无糖糖浆 → 阿洛酮糖 / 阿洛酮糖浆（用料和步骤，中英韩三语）
-- 用法：Supabase → SQL Editor → 粘贴 → Run（可重复运行）
update public.recipe_details set
  ingredients = (
    replace(replace(replace(replace(replace(replace(replace(replace(replace(ingredients::text,
      'sugar-free sweetener', 'allulose'), 'sugar-free syrup', 'allulose syrup'), 'sweetener', 'allulose'),
      '无糖代糖', '阿洛酮糖'), '代糖', '阿洛酮糖'), '无糖糖浆', '阿洛酮糖浆'),
      '무설탕 감미료', '알룰로스'), '감미료', '알룰로스'), '무설탕 시럽', '알룰로스 시럽'))
  )::jsonb,
  steps = (
    replace(replace(replace(replace(replace(replace(replace(replace(replace(steps::text,
      'sugar-free sweetener', 'allulose'), 'sugar-free syrup', 'allulose syrup'), 'sweetener', 'allulose'),
      '无糖代糖', '阿洛酮糖'), '代糖', '阿洛酮糖'), '无糖糖浆', '阿洛酮糖浆'),
      '무설탕 감미료', '알룰로스'), '감미료', '알룰로스'), '무설탕 시럽', '알룰로스 시럽')
  )::jsonb
where ingredients::text ~ '(sweetener|sugar-free syrup|代糖|无糖糖浆|감미료|무설탕 시럽)'
   or steps::text ~ '(sweetener|sugar-free syrup|代糖|无糖糖浆|감미료|무설탕 시럽)';
