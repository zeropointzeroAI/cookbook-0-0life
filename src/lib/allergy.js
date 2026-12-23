import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from './supabase.js'
import { useAuth } from './auth.jsx'
import { parseLine, segment } from './ingredients.js'
import { scaleLine, parseAmount } from './scale.js'

// 过敏替换（B 版）：设置页选过敏食物 → 打开菜谱自动换成「我的版本」
export const ALLERGENS = [
  ['egg', { zh: '鸡蛋', en: 'Egg', ko: '달걀' }],
  ['dairy', { zh: '牛奶', en: 'Dairy', ko: '우유' }],
  ['nuts', { zh: '坚果', en: 'Tree nuts', ko: '견과류' }],
  ['peanut', { zh: '花生', en: 'Peanut', ko: '땅콩' }],
  ['gluten', { zh: '麸质（小麦）', en: 'Gluten', ko: '글루텐' }],
  ['soy', { zh: '大豆', en: 'Soy', ko: '대두' }],
  ['fish', { zh: '鱼', en: 'Fish', ko: '생선' }],
  ['shellfish', { zh: '虾蟹贝', en: 'Shellfish', ko: '갑각류·조개' }],
  ['sesame', { zh: '芝麻', en: 'Sesame', ko: '참깨' }],
  ['honey', { zh: '蜂蜜', en: 'Honey', ko: '꿀' }],
  ['meat', { zh: '肉类', en: 'Meat', ko: '육류' }],
]
export const allergenName = (code, lang) => (ALLERGENS.find(([c]) => c === code)?.[1]?.[lang]) || code

// —— 设置：登录后存在 user_prefs（只有本人能看），同时存一份在本机；没登录只存本机 ——
const LS = 'allergy-prefs'
let state = (() => { try { return { allergies: [], autoSwap: true, ...JSON.parse(localStorage.getItem(LS) || '{}') } } catch { return { allergies: [], autoSwap: true } } })()
let loadedFor = null
const subs = new Set()
const emit = () => subs.forEach((f) => f())
const setState = (s) => { state = s; try { localStorage.setItem(LS, JSON.stringify(s)) } catch { /* 隐身模式 */ } emit() }

async function loadFor(uid) {
  if (!supabase || !uid || loadedFor === uid) return
  loadedFor = uid
  const { data, error } = await supabase.from('user_prefs').select('allergies, auto_swap').eq('user_id', uid).maybeSingle()
  if (error) return // 还没跑 0019：先用本机的
  if (data) setState({ allergies: data.allergies ?? [], autoSwap: data.auto_swap ?? true })
  else if (state.allergies.length) await supabase.from('user_prefs').upsert({ user_id: uid, allergies: state.allergies, auto_swap: state.autoSwap })
}

export function useAllergy() {
  const { user } = useAuth()
  useEffect(() => { loadFor(user?.id) }, [user?.id])
  const s = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)
  async function save(patch) {
    const next = { ...state, ...patch }
    setState(next)
    if (user && supabase) {
      const { error } = await supabase.from('user_prefs').upsert({ user_id: user.id, allergies: next.allergies, auto_swap: next.autoSwap, updated_at: new Date().toISOString() })
      if (error && !/user_prefs|relation|schema cache/i.test(error.message)) throw error
    }
  }
  return { ...s, save }
}

// —— 替换对照表（所有人可读），一次取完 ——
let swapCache = null
export function loadSwaps() {
  if (!supabase) return Promise.resolve(new Map())
  if (!swapCache) {
    swapCache = supabase.from('ingredient_swaps').select('*').order('position').then(({ data, error }) => {
      const m = new Map()
      if (!error) for (const s of data ?? []) m.set(s.from_ingredient, [...(m.get(s.from_ingredient) ?? []), s])
      return m
    })
  }
  return swapCache
}

// —— 算出每个食材行要不要换、换成什么 ——
// 返回数组（只对应食材行，不含组标题）：null 或 { allergens:[...], swap|null, id }
export function planSwaps(lines, index, swaps, allergies) {
  const isGroup = (l) => l && typeof l === 'object' && l.group
  const rows = lines.filter((l) => !isGroup(l)).map(parseLine)
  if (!allergies?.length || !index) return rows.map(() => null)
  return rows.map((r) => {
    const ids = new Set()
    for (const t of [r.en, r.zh, r.ko]) for (const p of segment(t, index)) if (p.id) ids.add(p.id)
    let hit = null
    for (const id of ids) {
      const al = (index.byId.get(id)?.allergens ?? []).filter((a) => allergies.includes(a))
      if (!al.length) continue
      const swap = (swaps?.get(id) ?? []).find((s) => !(s.to_allergens ?? []).some((a) => allergies.includes(a))) || null
      // 一行里有多个过敏食材时，优先拿有替换的那个；都没有就记第一个
      if (!hit || (!hit.swap && swap)) hit = { id, allergens: al, swap }
    }
    return hit
  })
}

// 替换后的份量和名字。名字里的 {7} 按原数量放大（份量栏留空）；否则份量 × ratio、单位不变
const COUNTABLE = /^(|pieces?|pcs|个|颗|只|개)$/i
export function swapLine(swap, row, factor, lang) {
  const nm = (l) => swap.to_name?.[l] || ''
  const tmpl = /\{[\d.]+\}/.test(nm('en') + nm('zh') + nm('ko'))
  if (tmpl) {
    let n = parseAmount(row.amount) || 1
    if (!COUNTABLE.test(row.unit || '') && swap.each_g && /^(g|ml)$/i.test(row.unit || '')) n = n / swap.each_g
    n *= factor
    const fill = (s) => s.replace(/\{([\d.]+)\}/g, (_, v) => { const x = v * n; return String(x >= 10 ? Math.round(x) : Math.round(x * 10) / 10) })
    return { amount: '', unit: '', name: { en: fill(nm('en')), zh: fill(nm('zh')), ko: fill(nm('ko')) } }
  }
  return { amount: row.amount ? scaleLine(String(row.amount), factor * (Number(swap.ratio) || 1)) : '', unit: row.unit, name: swap.to_name, scaled: true }
}

// 步骤文字：把要换的食材词换成短名，返回片段 [{ text, swapped }]
const langOf = (s) => (/[가-힣]/.test(s) ? 'ko' : /[㐀-鿿]/.test(s) ? 'zh' : 'en')
export function swapStep(text, index, swapById) {
  if (!text || !index || !swapById?.size) return [{ text }]
  const l = langOf(text)
  return segment(text, index).map((p) => {
    const s = p.id && swapById.get(p.id)
    if (!s) return { text: p.text }
    const short = s.to_short?.[l] || s.to_short?.en || s.to_name?.[l] || p.text
    return { text: short, swapped: true, was: p.text }
  })
}

// 菜谱列表用：一次取全部菜谱的食材，算出「含过敏原又没有替换」的菜谱 id
let ingCache = null
export function loadRecipeIngredients() {
  if (!supabase) return Promise.resolve(new Map())
  if (!ingCache) ingCache = supabase.from('recipe_details').select('item_id, ingredients').then(({ data, error }) => {
    if (error) { ingCache = null; throw error }
    return new Map((data ?? []).map((r) => [r.item_id, Array.isArray(r.ingredients) ? r.ingredients.filter(Boolean) : []]))
  })
  return ingCache
}
export function blockedRecipes(ingMap, index, swaps, allergies) {
  const out = new Set()
  if (!ingMap || !index || !allergies?.length) return out
  for (const [id, lines] of ingMap) if (planSwaps(lines, index, swaps, allergies).some((h) => h && !h.swap)) out.add(id)
  return out
}
