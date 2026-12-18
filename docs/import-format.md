# 菜谱「导入格式」（给 Claude 用）

用户把书页照片 / 文字发给 Claude，说「整理成导入格式」，Claude 回一段 JSON；
用户在网站「添加我的菜谱 → 一键导入 → 粘贴 Claude 整理好的菜谱」里粘贴，点「一键填入」。

## 规则（整理时必须照做）
- 三种语言都填：zh（简体）、en、ko。
- 步骤里提到食材时，把用量写在食材前面，例如「把 20 g 干海带放进 500 ml 清水里泡 10 分钟」，三种语言都一样。
- 英文标题每个单词首字母大写（Title Case），连字符后的词也大写，例如 "Mom's Beef Seaweed Soup (Miyeok-Guk)"。
- 糖、糖浆、蜂蜜、枫糖浆一律换成「阿洛酮糖 / 阿洛酮糖浆」（en: allulose / allulose syrup，ko: 알룰로스 / 알룰로스 시럽），并在名称里注明代替了什么。
- 酱油写「酿造酱油（配料只有大豆、小麦、盐、水）」。
- 用量尽量换成 g / ml，括号里保留原书写法，例如「16 g（1 大匙）」。
- categories 用分类 slug：chinese, korean, mexican, western, italian, snack, kid-diy, no-sugar。
- tags 用标签 slug：用餐场景 breakfast / main / snack / drink（选一个）；饮食 no-sugar, vegetarian, vegan, egg-free, dairy-free, gluten-free, nut-free；其他 high-protein, make-ahead。
- 符合「0糖0添加」（无添加糖、无人工添加剂）就在 tags 里加 no-sugar。无麸质要确认酱油、燕麦等都无麸质才加。

## 格式
```json
{
  "title":   {"zh": "", "en": "", "ko": ""},
  "summary": {"zh": "", "en": "", "ko": ""},
  "minutes": 10,
  "difficulty": "easy",            // easy | medium | hard
  "servings": 1,
  "cuisine": "western",
  "categories": ["western"],
  "tags": ["breakfast", "vegetarian", "egg-free", "no-sugar"],
  "ingredients": [
    {"group": {"zh": "用料", "en": "Ingredients", "ko": "재료"}},
    {"amount": "300", "unit": "ml", "name": {"zh": "无糖杏仁奶", "en": "unsweetened almond milk", "ko": "무가당 아몬드 우유"}}
  ],
  "steps": [
    {"zh": "……", "en": "……", "ko": "……"}
  ]
}
```
