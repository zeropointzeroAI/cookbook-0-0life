// 按食材自动识别饮食标签（保存时自动打上，不用人工选）
// 只看「有没有」：没有蛋 → #无蛋；没有奶 → #无奶；没有肉/鱼/海鲜 → #素食；三样都没有、也没有蜂蜜 → #纯素；没有坚果 → #无坚果
// 无麸质不自动建议：酱油、燕麦、调味料里常藏着麸质，容易标错。
const words = (list, g = '') => new RegExp(list.join('|'), 'i' + g)

// 先去掉「植物奶 / 杏仁奶 / 花生酱 / 椰子酸奶」这类不是真乳制品的说法，免得误判
const PLANT_DAIRY_LIST = [
  'almond milk', 'oat milk', 'soy milk', 'soya milk', 'coconut milk', 'rice milk', 'cashew milk', 'plant[- ]based (?:milk|yog(?:h)?urt|kefir)', 'coconut (?:yog(?:h)?urt|kefir|cream)',
  'peanut butter', 'almond butter', 'nut butter', 'cashew butter', 'cacao butter', 'cocoa butter',
  '杏仁奶', '燕麦奶', '豆奶', '豆浆', '椰奶', '椰浆', '植物奶', '椰子酸奶', '花生酱', '杏仁酱', '坚果酱',
  '아몬드 ?우유', '귀리 ?우유', '두유', '코코넛 ?밀크', '식물성 ?우유', '땅콩버터', '아몬드버터', '견과 ?버터',
]
const PLANT_DAIRY = words(PLANT_DAIRY_LIST, 'g')
const EGG = words(['\\beggs?\\b', 'egg yolk', 'mayonnaise', '蛋', '鸡蛋', '蛋黄', '蛋白(?!质)', '蛋清', '美乃滋', '달걀', '계란', '마요네즈'])
const DAIRY = words(['\\bmilk\\b', 'butter', 'cheese', 'yog(?:h)?urt', 'cream', 'kefir', 'ghee', 'parmesan', 'mozzarella', 'whey',
  '牛奶', '奶', '黄油', '奶酪', '芝士', '酸奶', '奶油', '乳', '우유', '버터', '치즈', '요거트', '요구르트', '크림', '케피어', '연유'])
const MEAT = words(['beef', 'pork', 'chicken', 'lamb', 'mutton', 'duck', 'turkey', 'bacon', 'ham\\b', 'sausage', 'mince', 'fish', 'salmon', 'tuna', 'anchov', 'shrimp', 'prawn', 'crab', 'squid', 'octopus', 'clam', 'mussel', 'oyster', 'fish sauce', 'gelatin',
  '牛肉', '猪肉', '鸡(?!蛋)', '羊肉', '鸭', '培根', '火腿', '香肠', '肉', '鱼', '三文鱼', '金枪鱼', '虾', '蟹', '鱿鱼', '章鱼', '蛤', '贝', '蚝', '鱼露', '明胶',
  '소고기', '돼지', '닭', '양고기', '오리', '베이컨', '햄', '소시지', '고기', '생선', '연어', '참치', '멸치', '새우', '꽃게', '게살', '오징어', '문어', '조개', '홍합', '굴', '액젓'])
const HONEY = words(['honey(?!dew)', '蜂蜜', '꿀'])
const NUT = words(['almond', 'peanut', 'hazelnut', 'walnut', 'cashew', 'pecan', 'pistachio', 'macadamia', 'brazil nut', 'pine nut', '\\bnuts?\\b',
  '杏仁', '花生', '榛子', '核桃', '腰果', '碧根果', '开心果', '夏威夷果', '松子', '坚果', '아몬드', '땅콩', '헤이즐넛', '호두', '캐슈', '피칸', '피스타치오', '마카다미아', '잣', '견과'])

const text = (line) => {
  if (!line || typeof line !== 'object' || line.group) return ''
  const n = line.name
  return typeof n === 'string' ? n : [n?.en, n?.zh, n?.ko].filter(Boolean).join(' / ')
}

// 返回饮食标签 slug 列表（自动识别，不用人工选）
// 两种依据一起用：① 关键词；② 认出的食材在食材库里标的过敏原（0011 之后才有，更准）
// index 可选：传入 loadIngredientIndex() 的结果；lineIds 是每一行认出的食材 id
export function suggestDietTags(lines, index, lineIds) {
  const items = (lines || []).map(text).filter(Boolean)
  if (!items.length) return []
  const has = (re, strip) => items.some((s) => re.test(strip ? s.replace(PLANT_DAIRY, ' ') : s))
  const al = new Set()
  let allMatched = !!index
  if (index && lineIds) {
    const real = (lines || []).filter((l) => !(l && typeof l === 'object' && l.group))
    real.forEach((_, k) => {
      const ids = lineIds[k] || []
      if (!ids.length) allMatched = false
      for (const id of ids) for (const a of index.byId.get(id)?.allergens ?? []) al.add(a)
    })
  } else allMatched = false
  const egg = has(EGG) || al.has('egg')
  const dairy = has(DAIRY, true) || al.has('dairy')
  const meat = has(MEAT) || al.has('meat') || al.has('fish') || al.has('shellfish')
  const honey = has(HONEY) || al.has('honey')
  const nut = has(NUT) || al.has('nuts') || al.has('peanut')
  const out = []
  if (!meat) out.push('vegetarian')
  if (!meat && !egg && !dairy && !honey) out.push('vegan')
  if (!egg) out.push('egg-free')
  if (!dairy) out.push('dairy-free')
  if (!nut) out.push('nut-free')
  // 无麸质：只有每一行都认出了食材、而且都没标麸质时才打（酱油、燕麦常藏麸质）
  if (allMatched && !al.has('gluten')) out.push('gluten-free')
  return out
}

// 菜谱网站给的分类（recipeCategory）→ 用餐场景标签
export function mealTagFromCategory(cat) {
  const c = String(cat || '').toLowerCase()
  if (/breakfast|brunch|아침|早餐|早饭/.test(c)) return 'breakfast'
  if (/drink|smoothie|juice|beverage|음료|饮/.test(c)) return 'drink'
  if (/snack|dessert|sweet|baking|cake|cookie|간식|디저트|点心|甜点|零食/.test(c)) return 'snack'
  if (/main|dinner|lunch|supper|entr[eé]e|식사|저녁|점심|正餐|主菜|晚餐|午餐/.test(c)) return 'main'
  return null
}
