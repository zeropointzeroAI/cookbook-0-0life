import { supabase } from './supabase.js'

// —— 1. 把一行食材拆成「份量 / 单位 / 英文名 / 中文名」——
// 支持旧数据的整句写法："10 pieces, 20 cm pita / 口袋饼"、"80g sour cream 酸奶油"、"5 eggs / 鸡蛋"
const UNITS = ['g', 'kg', 'mg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'cups', 'oz', 'lb', 'pieces', 'piece', 'pcs', 'sheets', 'sheet', 'slices', 'slice', 'cloves', 'clove', 'stalks', 'stalk', 'pinch', 'cans', 'can', 'packs', 'pack', 'bunch', 'bunches', 'tablespoons', 'teaspoons', 'tablespoon', 'teaspoon']
const NUM = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔])(?:\s*[–-]\s*\d+(?:\.\d+)?)?`
const LEAD = new RegExp(String.raw`^(${NUM})\s*(${UNITS.join('|')})?\b\.?\s*,?\s*`, 'i')
const HAN = /[㐀-鿿]/

export function parseLine(raw) {
  if (raw && typeof raw === 'object') return { amount: raw.amount ?? '', unit: raw.unit ?? '', en: raw.name?.en ?? '', zh: raw.name?.zh ?? '', ko: raw.name?.ko ?? '', buy: raw.buy }
  let s = String(raw ?? '').replace(/​/g, '').replace(/\s+/g, ' ').trim()
  let amount = '', unit = ''
  const m = s.match(LEAD)
  if (m) { amount = m[1]; unit = m[2] ?? ''; s = s.slice(m[0].length) }
  let en = s, zh = ''
  const slash = s.match(/^(.*?)\s*[/／]\s*(?=[^/]*[㐀-鿿])(.*)$/)
  if (slash) { en = slash[1]; zh = slash[2] }
  else { const i = s.search(HAN); if (i > 0) { en = s.slice(0, i); zh = s.slice(i) } else if (i === 0) { en = ''; zh = s } }
  return { amount, unit, en: en.replace(/[\s,]+$/, '').trim(), zh: zh.trim(), ko: '' }
}

// —— 2. 食材库（175 种左右，一次取完放内存）——
let cache = null
const COLS = 'id, name_key, name, description, image_url, merged_into'
// 水、冰这类不是食材，不加链接
const NOT_FOOD_KEY = /^(水|清水|温水|冷水|热水|开水|冰水|冰块|冰|凉水|淘米水|water|warm water|cold water|hot water|boiling water|ice|ice water|ice cubes|물|찬물|따뜻한 물|뜨거운 물|얼음|얼음물)$/i
const WATERY = /清水|温水|开水|热水|冷水|凉水|\bwater\b/i
const REAL_WATERY = /coconut water|water spinach|watermelon|rose water|sparkling water|椰子水|空心菜/i
const isNotFood = (i) => [i.name_key, ...Object.values(i.name ?? {})].some((x) => x && (NOT_FOOD_KEY.test(String(x).trim()) || (WATERY.test(x) && !REAL_WATERY.test(x))))
// 这些词整段不加链接（例如「淘米水」里的「米」不是大米）
const STOP_PHRASES = ['淘米水', '洗米水', 'rice-rinsing water', 'rice rinsing water', 'rice water', '쌀뜨물']

export function loadIngredientIndex() {
  if (!supabase) return Promise.resolve({ list: [], byId: new Map() })
  if (!cache) {
    // 先带上别名 / 过敏原（0011 之后才有）；还没跑 0011 时退回旧字段
    cache = supabase.from('ingredients').select(`${COLS}, aliases, allergens`)
      .then((r) => (r.error ? supabase.from('ingredients').select(COLS) : r))
      // 食材库节点的三语名也算进来（有的食材在食材表里只有英文 / 韩文名，例如 carrot 没有「胡萝卜」）
      .then(async (r) => {
        const n = await supabase.from('ranking_nodes').select('name, ingredient_id').not('ingredient_id', 'is', null)
        return { ...r, nodes: n.error ? [] : n.data }
      })
      .then(({ data, error, nodes }) => {
        if (error) throw error
        const byId = new Map(data.map((i) => [i.id, i]))
        const extra = new Map()
        for (const nd of nodes ?? []) if (byId.has(nd.ingredient_id)) extra.set(nd.ingredient_id, [...(extra.get(nd.ingredient_id) ?? []), ...Object.values(nd.name ?? {})])
        const isHan = (w) => HAN.test(w) || /[가-힣]/.test(w)
        const list = data
          .filter((i) => !isNotFood(i) && !(i.merged_into && byId.get(i.merged_into) && isNotFood(byId.get(i.merged_into))))
          .map((i) => ({ ...i, target: i.merged_into && byId.get(i.merged_into) ? i.merged_into : i.id }))
          .flatMap((i) => [
            i.name_key && { key: i.name_key.toLowerCase(), id: i.target, han: false },
            ...['en', 'zh', 'ko'].map((l) => i.name?.[l] && { key: String(i.name[l]).toLowerCase(), id: i.target, han: isHan(i.name[l]) }),
            ...(i.aliases ?? []).map((a) => a && { key: String(a).toLowerCase(), id: i.target, han: isHan(a) }),
            ...(extra.get(i.id) ?? []).map((a) => a && { key: String(a).toLowerCase(), id: i.target, han: isHan(a) }),
          ])
          // 英文名自动加复数：carrot → carrots，potato → potatoes，berry → berries
          .flatMap((x) => (!x || x.han || /s$/.test(x.key) ? [x] : [x, { ...x, key: /[^aeiou]y$/.test(x.key) ? x.key.slice(0, -1) + 'ies' : /(o|ch|sh|x)$/.test(x.key) ? x.key + 'es' : x.key + 's' }]))
          .filter((x) => x && x.key.length >= (x.han ? 1 : 2) && !NOT_FOOD_KEY.test(x.key))
          // 长的先匹配：「unsweetened almond milk」先认成杏仁奶，不会只认出 milk
          .sort((a, b) => b.key.length - a.key.length)
        return { list, byId }
      })
      .catch((e) => { cache = null; throw e })
  }
  return cache
}
export function resetIngredientIndex() { cache = null }

// 一行食材（字符串或对象）里认出的食材 id（去重）
export function lineIngredientIds(line, index) {
  if (!line || (typeof line === 'object' && line.group)) return []
  const r = parseLine(line)
  const ids = new Set()
  for (const t of [r.en, r.zh, r.ko]) for (const seg of segment(t, index)) if (seg.id) ids.add(seg.id)
  return [...ids]
}

// —— 3. 在一段文字里找出所有食材词，切成片段（只给食材词本身加下划线）——
export function segment(text, index) {
  if (!text || !index?.list?.length) return [{ text }]
  const low = text.toLowerCase()
  const taken = new Array(text.length).fill(false)
  // 括号里的说明（如「instead of sugar」「切丁」）不认食材：先把括号里的位置标成已占用
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '(' || c === '（') depth++
    if (depth > 0) taken[i] = true
    if ((c === ')' || c === '）') && depth > 0) depth--
  }
  for (const w of STOP_PHRASES) {
    let at = low.indexOf(w)
    while (at >= 0) { for (let i = at; i < at + w.length; i++) taken[i] = true; at = low.indexOf(w, at + 1) }
  }
  const hits = []
  for (const k of index.list) {
    let from = 0
    while (true) {
      const at = low.indexOf(k.key, from)
      if (at < 0) break
      const end = at + k.key.length
      // 单个韩文字（김、떡、밥）要独立成词，免得「김칫국물」里的「김」被认成海苔
      const HG = /[가-힣]/
      const oneHangul = k.key.length === 1 && HG.test(k.key)
      const okBound = oneHangul ? (at === 0 || !HG.test(low[at - 1])) && (end === low.length || !HG.test(low[end]))
        : k.han || ((at === 0 || !/[a-z]/.test(low[at - 1])) && (end === low.length || !/[a-z]/.test(low[end])))
      if (okBound && !taken.slice(at, end).some(Boolean)) {
        for (let i = at; i < end; i++) taken[i] = true
        hits.push({ at, end, id: k.id })
      }
      from = at + 1
    }
  }
  hits.sort((a, b) => a.at - b.at)
  const out = []
  let pos = 0
  for (const h of hits) {
    if (h.at > pos) out.push({ text: text.slice(pos, h.at) })
    out.push({ text: text.slice(h.at, h.end), id: h.id })
    pos = h.end
  }
  if (pos < text.length) out.push({ text: text.slice(pos) })
  return out
}

// —— 4. 联盟平台识别与声明文字 ——
export function platformOf(url) {
  if (!url) return null
  if (/coupang\.com/.test(url)) return 'coupang'
  if (/oliveyoung\.co\.kr/.test(url)) return 'oliveyoung'
  if (/iherb\.com|iherb\.co/.test(url)) return 'iherb'
  return 'other'
}
export const PLATFORM_LABEL = { coupang: 'Coupang', oliveyoung: 'Olive Young', iherb: 'iHerb', other: 'Buy' }
// 韩国法规要求的대가성 문구（固定用韩文，按平台官方要求的写法）
export const DISCLOSURE_KO = {
  coupang: '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
  oliveyoung: '이 포스팅은 올리브영 쇼핑 큐레이터 활동의 일환으로, 구매 시 일정 금액의 수수료를 제공받습니다.',
  iherb: '이 페이지에는 아이허브 제휴 링크가 포함되어 있으며, 구매 시 일정 금액의 수수료를 제공받습니다.',
  other: '이 페이지에는 제휴 링크가 포함되어 있으며, 구매 시 일정 금액의 수수료를 제공받을 수 있습니다.',
}
