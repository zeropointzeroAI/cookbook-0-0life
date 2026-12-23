import { looseJson } from './looseJson.js'
import { supabase } from './supabase.js'
import { parseLine } from './ingredients.js'

// 一键导入：两种来源都整理成同一个样子，再交给编辑页填表
// { title:{zh,en,ko}, summary:{…}, minutes, difficulty, servings, cuisine, categories:[slug], cover,
//   ingredients:[{group:{…}} | {amount, unit, name:{…}}], steps:[{text:{…}}] }

const LANG3 = ['zh', 'en', 'ko']
const tri = (v) => (typeof v === 'string' ? { zh: '', en: v, ko: '' } : Object.fromEntries(LANG3.map((l) => [l, String(v?.[l] ?? '')])))

// —— 1. 粘贴：Claude 整理好的「导入格式」（JSON，允许外面包着 ```json ）——
export function parsePasted(text) {
  let d
  try { d = looseJson(text) } catch { throw new Error('format') }
  if (Array.isArray(d)) d = d[0]
  // 有的 AI 会包一层：{"recipe": {...}}
  if (d && typeof d === 'object' && !d.title) { const inner = Object.values(d).find((v) => v && typeof v === 'object' && v.title); if (inner) d = inner }
  if (!d || typeof d !== 'object' || !d.title) throw new Error('format')
  const ings = (Array.isArray(d.ingredients) ? d.ingredients : []).map((x) => {
    if (x && typeof x === 'object' && x.group) return { group: tri(x.group) }
    if (typeof x === 'string') return x
    return { amount: String(x?.amount ?? ''), unit: String(x?.unit ?? ''), name: tri(x?.name) }
  })
  const sec = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.round(Number(v))))
  const steps = (Array.isArray(d.steps) ? d.steps : []).map((x) => ({ text: tri(x?.text ?? x), start: sec(x?.start), end: sec(x?.end) }))
  return {
    title: tri(d.title), summary: tri(d.summary),
    minutes: d.minutes ?? '', difficulty: ['easy', 'medium', 'hard'].includes(d.difficulty) ? d.difficulty : 'easy',
    servings: d.servings ?? '', cuisine: d.cuisine ?? '',
    categories: Array.isArray(d.categories) ? d.categories : [],
    cover: typeof d.cover === 'string' ? d.cover : '',
    tags: Array.isArray(d.tags) ? d.tags.map((x) => String(x).toLowerCase()) : [],
    video: typeof d.video === 'string' ? d.video.trim() : '',
    ingredients: ings, steps,
  }
}

// —— 2. 网址：由 Supabase 的 recipe-import 小服务读网页里的标准菜谱数据 ——
export async function importFromUrl(url) {
  const { data, error } = await supabase.functions.invoke('recipe-import', { body: { url } })
  if (error) {
    let code = ''
    try { code = (await error.context?.json())?.error ?? '' } catch { /* ignore */ }
    if (/FunctionsFetchError|Failed to send|404/i.test(`${error.name} ${error.message}`) && !code) throw new Error('not-deployed')
    throw new Error(code || error.message)
  }
  const lang = LANG3.includes(data.lang) ? data.lang : 'en'
  const one = (v) => ({ zh: '', en: '', ko: '', [lang]: v || '' })
  const ingredients = (data.ingredients || []).map((line) => {
    const p = toMetric(parseLine(line))
    // 解析器把汉字放进 zh、其他放进 en；导入时整句名称放进网页本身的语言
    const name = [p.en, p.zh].filter(Boolean).join(' ')
    return { amount: p.amount, unit: p.unit, name: one(name || line) }
  })
  return {
    lang, source: data.source,
    title: one(data.title), summary: one(data.summary),
    minutes: data.minutes ?? '', difficulty: 'easy', servings: data.servings ?? '', cuisine: data.cuisine ?? '',
    categories: [], cover: '', image: data.image, category: data.category ?? null,
    ingredients, steps: (data.steps || []).map((s) => ({ text: one(s) })),
  }
}

// 英美单位换成克 / 毫升（网站统一用公制）：oz、lb、fl oz；保留到 5 的整数倍
const METRIC = { oz: ['g', 28.35], ounce: ['g', 28.35], ounces: ['g', 28.35], lb: ['g', 453.6], lbs: ['g', 453.6], pound: ['g', 453.6], pounds: ['g', 453.6], 'fl oz': ['ml', 29.57] }
function toMetric(p) {
  if (!p.unit && /^fl\.? ?oz\.?\s+/i.test(p.en || '')) p = { ...p, unit: 'fl oz', en: p.en.replace(/^fl\.? ?oz\.?\s+/i, '') }
  const m = METRIC[String(p.unit || '').toLowerCase()]
  const n = Number(String(p.amount).replace(',', '.'))
  if (!m || !Number.isFinite(n) || n <= 0) return p
  const v = n * m[1]
  return { ...p, amount: String(v >= 20 ? Math.round(v / 5) * 5 : Math.round(v)), unit: m[0] }
}

// base64 图片 → File（再用 uploadImage 存进自己的图片库）
export function imageFile(img) {
  if (!img?.base64) return null
  const bin = atob(img.base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const ext = (img.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace(/\+.*/, '')
  return new File([bytes], `import.${ext}`, { type: img.type })
}
