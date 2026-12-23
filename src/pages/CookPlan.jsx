import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listPlan, addPlanEntry, updatePlanEntry, deletePlanEntry, copyPlan, ymd, listShoppingLists, saveShoppingList, updateShoppingList, deleteShoppingList, getIngredientRankings, listItems, listUserBookmarks, listUserRecipes, getItem, imgUrl } from '../lib/api.js'
import { loadIngredientIndex, parseLine, segment, platformOf, PLATFORM_LABEL } from '../lib/ingredients.js'
import { toBase, parseAmount, parsePackage } from '../lib/cost.js'
import { CalendarPlusIcon } from '../components/Icons.jsx'

// My Cook Plan：一列排下来的每日计划（早餐 / 正餐 / 点心）+ 像订机票一样选日期范围 + 自动汇总购物清单 + 打印 + 复制上一段
export const SLOTS = ['breakfast', 'main', 'snack']
const DAY = 86400000
const parse = (s) => new Date(s + 'T00:00:00')
const addDays = (s, n) => ymd(new Date(parse(s).getTime() + n * DAY))
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY)
const monday = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x) }
const locale = (lang) => (lang === 'zh' ? 'zh-CN' : lang === 'ko' ? 'ko-KR' : 'en-US')

// —— 日期范围选择（设计稿：预设 + 两个月 + 底部「开始 → 结束 · N 天」+ 取消 / 确定）——
function RangePicker({ from, to, onApply, onClose }) {
  const { t, lang } = useI18n()
  const [a, setA] = useState(from)
  const [b, setB] = useState(to)
  const [picking, setPicking] = useState(false) // 点了开始、等结束
  const [hover, setHover] = useState(null)
  const [month, setMonth] = useState(() => from.slice(0, 7))
  const today = ymd(new Date())
  const fmt = (s) => parse(s).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric', weekday: 'short' })
  const pick = (d) => {
    if (!picking) { setA(d); setB(d); setPicking(true); return }
    let x = a, y = d
    if (y < x) [x, y] = [y, x]
    if (diffDays(x, y) > 30) y = addDays(x, 30)
    setA(x); setB(y); setPicking(false)
  }
  const preset = (x, y) => { setA(x); setB(y); setPicking(false); setMonth(x.slice(0, 7)) }
  const m0 = parse(month + '-01')
  const months = [month, ymd(new Date(m0.getFullYear(), m0.getMonth() + 1, 1)).slice(0, 7)]
  const shiftMonth = (n) => setMonth(ymd(new Date(m0.getFullYear(), m0.getMonth() + n, 1)).slice(0, 7))
  const lo = picking && hover ? (hover < a ? hover : a) : a
  const hi = picking && hover ? (hover < a ? a : hover) : b
  const weekHead = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(lang), { weekday: 'narrow' }))
  const nDays = diffDays(a, b) + 1
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const pill = (on) => `h-[34px] px-3.5 rounded-full text-[14px] ${on ? 'bg-ink text-white' : 'border border-line bg-white'}`
  const pre = [
    [t('plan.nextWeek'), addDays(monday(), 7), addDays(monday(), 13)],
    [t('plan.thisWeek'), monday(), addDays(monday(), 6)],
    [t('plan.next14'), today, addDays(today, 13)],
  ]
  const mobile = window.matchMedia('(max-width: 1023px)').matches
  const view = (
    <>
      <div className="fixed inset-0 z-30 max-lg:z-[60] max-lg:bg-black/55" onClick={onClose} aria-hidden />
      <div role="dialog" aria-label={t('plan.pickDates')} className="absolute z-40 top-16 right-0 w-[700px] max-w-[calc(100vw-2rem)] max-lg:fixed max-lg:z-[61] max-lg:inset-x-4 max-lg:top-1/2 max-lg:-translate-y-1/2 max-lg:mx-auto max-lg:w-auto max-lg:max-h-[88dvh] max-lg:overflow-y-auto bg-white border border-line rounded-2xl shadow-[0_24px_60px_rgba(32,25,20,.16)] px-5 sm:px-7 py-6">
        <div className="flex flex-wrap gap-2 items-center">
          {pre.map(([label, x, y]) => <button key={label} onClick={() => preset(x, y)} className={pill(a === x && b === y)}>{label}</button>)}
          <span className="ml-auto flex gap-1">
            <button onClick={() => shiftMonth(-1)} className="w-9 h-9 rounded-full hover:bg-bg text-muted" aria-label="Previous month">‹</button>
            <button onClick={() => shiftMonth(1)} className="w-9 h-9 rounded-full hover:bg-bg text-muted" aria-label="Next month">›</button>
          </span>
        </div>
        <div className="mt-5 grid sm:grid-cols-2 gap-9">
          {months.map((m, mi) => {
            const first = parse(m + '-01')
            const lead = (first.getDay() + 6) % 7
            const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
            return (
              <div key={m} className={mi === 1 ? 'hidden sm:block' : ''}>
                <div className="text-center font-serif text-[18px]">{first.toLocaleDateString(locale(lang), { year: 'numeric', month: 'long' })}</div>
                <div className="mt-3 grid grid-cols-7 gap-y-1 text-center text-[14px]">
                  {weekHead.map((w, i) => <span key={i} className="text-[12px] text-muted pb-1.5">{w}</span>)}
                  {Array.from({ length: lead }, (_, i) => <span key={'b' + i} />)}
                  {Array.from({ length: n }, (_, i) => {
                    const d = `${m}-${String(i + 1).padStart(2, '0')}`
                    const inR = d >= lo && d <= hi
                    const s = d === lo, e = d === hi
                    const band = inR && lo !== hi ? (s ? 'rounded-l-full' : e ? 'rounded-r-full' : '') : ''
                    return (
                      <button key={d} onClick={() => pick(d)} onMouseEnter={() => setHover(d)} className={`h-[38px] grid place-items-center ${inR && lo !== hi ? 'bg-[#F6E3D3]' : ''} ${band}`}>
                        <span className={`w-9 h-9 rounded-full grid place-items-center tabular-nums ${s || e ? 'bg-primary text-white font-semibold' : d < today ? 'text-muted' : ''} ${!s && !e ? 'hover:ring-1 hover:ring-line' : ''} ${d === today && !s && !e ? 'underline underline-offset-4' : ''}`}>{i + 1}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-5 pt-4 border-t border-line flex flex-wrap gap-3 justify-between items-center">
          <span className="text-[15px]">{picking ? t('plan.pickEnd') : <>{t('plan.from')} <b className="font-medium">{fmt(a)}</b> → {t('plan.to')} <b className="font-medium">{fmt(b)}</b> · {t('plan.nDays').replace('{n}', nDays)}</>}</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="h-[42px] px-[18px] rounded-lg border border-line bg-white text-[15px]">{t('plan.cancel')}</button>
            <button onClick={() => { onApply(a, b); onClose() }} disabled={picking} className="h-[42px] px-[22px] rounded-lg bg-primary text-white text-[15px] font-medium disabled:opacity-50">{t('plan.ok')}</button>
          </div>
        </div>
      </div>
    </>
  )
  // 手机上挂到 body，保证居中在整个屏幕、盖住顶部栏
  return mobile ? createPortal(view, document.body) : view
}

// 菜谱属于哪一餐：看它的用餐标签（早餐 / 正餐 / 点心；饮品算点心），没有就算正餐
const slotOf = (r) => { const tag = (r.tags || []).find((x) => x.kind === 'meal'); return tag ? (SLOTS.includes(tag.slug) ? tag.slug : tag.slug === 'drink' ? 'snack' : 'main') : 'main' }
const TINT = { breakfast: '#F2EADF', main: '#F3DFD6', snack: '#E4EADB' }

// 菜谱纸卡（和「菜谱夹」同一款）：0.0_Cook 标、照片、菜名、编号和用时
function PaperCard({ r, no, small = false }) {
  const { pick } = useI18n()
  return (
    <span className="paper-card" style={small ? { width: 'var(--mini, 76px)' } : undefined}>
      <span className="paper">
        <span className="frame">
          <span className="mark">0.0_Cook</span>
          {r.cover_url ? <img src={imgUrl(r.cover_url)} alt="" draggable={false} /> : <span className="noimg" />}
          <span className="zh">{pick(r.title)}</span>
          <span className="ft">{no != null && <span>No. {String(no).padStart(2, '0')}</span>}{r.recipe?.minutes ? <span>{r.recipe.minutes} min</span> : null}</span>
        </span>
      </span>
    </span>
  )
}

// —— 左边：菜谱卡片（可拖到右边的日子里，或点「+」加到选中的那一天）——
// 手机：长按菜谱卡片 0.3 秒拿起来，拖到右边的日期上松手
function useTouchDrag(onDrop, setOver) {
  const st = useRef(null)
  const end = () => { const s = st.current; if (!s) return; clearTimeout(s.timer); s.ghost?.remove(); document.removeEventListener('touchmove', s.move); document.removeEventListener('touchend', s.up); document.removeEventListener('touchcancel', s.up); st.current = null; setOver(null) }
  useEffect(() => end, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (e, r) => {
    end()
    const t0 = e.touches[0], el = e.currentTarget
    const s = { x: t0.clientX, y: t0.clientY, r, day: null }
    s.move = (ev) => {
      const t = ev.touches[0]
      if (!s.ghost) { if (Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10) end(); return }
      ev.preventDefault()
      s.ghost.style.transform = `translate(${t.clientX - 110}px, ${t.clientY - 64}px) rotate(-4deg)`
      const hit = document.elementFromPoint(t.clientX, t.clientY)?.closest('[data-day]')
      s.day = hit?.dataset.day || null; setOver(s.day)
    }
    s.up = (ev) => { const was = !!s.ghost, day = s.day; if (was) ev.preventDefault(); end(); if (was && day) onDrop(day, r) }
    s.timer = setTimeout(() => {
      const card = el.querySelector('.paper-card'); if (!card) return
      const g = card.cloneNode(true)
      Object.assign(g.style, { position: 'fixed', left: '0', top: '0', width: '90px', zIndex: '100', pointerEvents: 'none', opacity: '.92', transform: `translate(${s.x - 110}px, ${s.y - 64}px) rotate(-4deg)` })
      document.body.appendChild(g); s.ghost = g
      navigator.vibrate?.(12)
    }, 300)
    document.addEventListener('touchmove', s.move, { passive: false })
    document.addEventListener('touchend', s.up, { passive: false })
    document.addEventListener('touchcancel', s.up)
    st.current = s
  }
}

function RecipeGrid({ onAdd, activeLabel, onTouchDrop, setOver }) {
  const touchDrag = useTouchDrag(onTouchDrop, setOver)
  const { t, pick } = useI18n()
  const { user } = useAuth()
  const [tab, setTab] = useState('mine')
  const [q, setQ] = useState('')
  const lists = useAsync(async () => {
    const [mine, saved] = await Promise.all([listUserRecipes(user.id).catch(() => []), listUserBookmarks(user.id).then((l) => l.filter((x) => x.type === 'recipe')).catch(() => [])])
    return { mine, saved }
  }, [user.id])
  const all = useAsync(() => (tab === 'all' ? listItems({ type: 'recipe', limit: 300 }) : Promise.resolve(null)), [tab])
  useEffect(() => { if (lists.data && !lists.data.mine.length) setTab(lists.data.saved.length ? 'saved' : 'all') }, [lists.data])
  const src = (tab === 'all' ? all.data : lists.data?.[tab]) || []
  const needle = q.trim().toLowerCase()
  const list = needle ? src.filter((r) => JSON.stringify(r.title).toLowerCase().includes(needle)) : src
  const pill = (on) => `h-9 px-3 text-[14px] sm:h-10 sm:px-5 sm:text-[15px] rounded-full ${on ? 'bg-ink text-white' : 'border border-line bg-white'}`
  return (
    <section className="flex-1 min-w-0 no-print">
      <div className="flex flex-wrap gap-2 items-center">
        {[['mine', t('plan.mine')], ['saved', t('plan.saved')], ['all', t('plan.all')]].map(([k, label]) => <button key={k} onClick={() => setTab(k)} className={pill(tab === k)}>{label}</button>)}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('plan.search')} className="ml-auto h-10 w-full sm:w-56 rounded-full border border-line bg-white px-4 text-[15px]" />
      </div>
      <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-4 sm:gap-x-6 sm:gap-y-7">
        {list.map((r, i) => (
          <div key={r.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', JSON.stringify({ id: r.id, servings: r.recipe?.servings, slot: slotOf(r) })); e.dataTransfer.effectAllowed = 'copy' }}
            onTouchStart={(e) => touchDrag(e, r)} onContextMenu={(e) => e.preventDefault()}
            className="group relative cursor-grab active:cursor-grabbing select-none [-webkit-touch-callout:none]">
            <Link to={`/recipes/${r.id}`} draggable={false} aria-label={pick(r.title)}><PaperCard r={r} no={i + 1} /></Link>
            <button onClick={() => onAdd(r)} aria-label={`${t('plan.addTo')} · ${activeLabel}`} data-tip={`${t('plan.addTo')} · ${activeLabel}`}
              className="icon-btn !absolute right-1 -top-3 !w-8 !h-8 sm:!w-9 sm:!h-9 bg-white text-[20px] leading-none shadow-[0_1px_4px_rgba(32,25,20,.18)] lg:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">+</button>
          </div>
        ))}
      </div>
      {!list.length && <p className="mt-10 text-center text-muted">{(lists.loading || all.loading) ? t('common.loading') : t('plan.noResult')}</p>}
    </section>
  )
}

// —— 购物清单：把范围内所有菜谱的用料按份量换算后合并 ——
const NOT_BUY = /^(水|清水|温水|冷水|热水|开水|冰水|冰块|冰|凉水|淘米水|water|warm water|cold water|hot water|boiling water|ice|ice water|ice cubes|물|찬물|따뜻한 물|뜨거운 물|얼음|얼음물|쌀뜨물)\b/i
const clean = (s) => String(s || '').replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, ' ').replace(/[,，、:：\s]+$/, '').trim()
function buildShopping(entries, index, lang) {
  const map = new Map()
  for (const e of entries) {
    const base = Number(e.item.recipe?.servings) || 2
    const factor = (Number(e.servings) || base) / base
    for (const raw of e.item.recipe?.ingredients || []) {
      if (!raw || raw.group) continue
      const r = parseLine(raw)
      const nameAny = clean(r.en) || clean(r.zh) || clean(r.ko)
      if (!nameAny || [r.en, r.zh, r.ko].some((x) => NOT_BUY.test(clean(x)))) continue
      let id = null
      if (index) for (const tx of [r.en, r.zh, r.ko]) { const s = segment(tx, index).find((p) => p.id); if (s) { id = s.id; break } }
      const key = id || nameAny.toLowerCase()
      const ing = id && index?.byId.get(id)
      const label = (ing && (ing.name?.[lang] || ing.name?.en || ing.name?.zh)) || clean(r[lang]) || nameAny
      const cur = map.get(key) || { key, id, label, mass: 0, count: 0, other: [], recipes: new Set() }
      cur.recipes.add(e.item.id)
      const amt = parseAmount(r.amount)
      const b = toBase(amt != null ? amt * factor : null, r.unit)
      if (b?.kind === 'mass') cur.mass += b.value
      else if (b?.kind === 'count') cur.count += b.value
      else if (amt != null) cur.other.push(`${Math.round(amt * factor * 10) / 10}${r.unit ? ' ' + r.unit : ''}`)
      else cur.taste = true
      map.set(key, cur)
    }
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, locale(lang)))
}
const fmtQty = (x, t) => {
  const parts = []
  if (x.mass) parts.push(x.mass >= 1000 ? `${Math.round(x.mass / 100) / 10} kg` : `${Math.round(x.mass)} g`)
  if (x.count) parts.push(`×${Math.round(x.count * 10) / 10}`)
  parts.push(...x.other)
  if (!parts.length && x.taste) parts.push(t('plan.toTaste'))
  return parts.join(' + ')
}

// 保存清单的弹窗：默认名字是日期范围，可以改
function SaveListDialog({ defaultName, count, onSave, onClose }) {
  const { t } = useI18n()
  const [name, setName] = useState(defaultName)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) { setErr(t('plan.nameEmpty')); return }
    setBusy(true); setErr('')
    try { await onSave(name.trim().slice(0, 80)) } catch (x) { setErr(x.message); setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 grid place-items-center p-4 no-print" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="save-list-title"
        className="w-full max-w-md bg-bg rounded-2xl shadow-2xl p-6 grid gap-4">
        <div>
          <p id="save-list-title" className="font-serif text-[24px]">{t('plan.saveTitle')}</p>
          <p className="mt-1 text-[14px] text-muted">{t('plan.saveHint').replace('{n}', count)}</p>
        </div>
        <label className="grid gap-1.5">
          <span className="text-[14px] text-muted">{t('plan.listName')}</span>
          <input autoFocus value={name} onChange={(e) => { setName(e.target.value); setErr('') }} onFocus={(e) => e.target.select()} maxLength={80}
            aria-describedby="save-list-err" className="h-12 rounded-lg border border-line bg-white px-4 text-[16px]" />
          <span id="save-list-err" aria-live="polite" className="text-[13px] text-[#A32D2D] min-h-[1em]">{err}</span>
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-11 px-5 rounded-lg border border-line bg-white text-[15px]">{t('plan.cancel')}</button>
          <button type="submit" disabled={busy} className="h-11 px-5 rounded-lg bg-primary text-white text-[15px] font-medium disabled:opacity-60">{busy ? t('common.loading') : t('plan.saveAndMake')}</button>
        </div>
      </form>
    </div>
  )
}

// 保存过的购物清单：像排行榜一样罗列名字，放在计划表上方；点开是弹窗（同打印页），可以打勾、打印、改名、删除
function ListIndex({ lists, onOpen }) {
  const { t, lang } = useI18n()
  if (!lists.length) return null
  const fmtDate = (s) => new Date(s).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })
  return (
    <section className="mb-10 no-print">
      <h2 className="font-serif text-[26px] sm:text-[32px] leading-none">{t('plan.myLists')}</h2>
      <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-line">
        {lists.map((l) => {
          const done = (l.checked || []).length, all = (l.items || []).length, dishes = (l.menu || []).length
          return (
            <button key={l.id} onClick={() => onOpen(l.id)} className="text-left border-r border-b border-line px-5 sm:px-6 py-5 flex items-baseline justify-between gap-3 hover:bg-card hover:text-primary">
              <span className="min-w-0">
                <span className="block font-medium text-[16px] sm:text-[17px] leading-snug truncate">{l.name}</span>
                <span className="block mt-1 text-[13px] text-muted">{fmtDate(l.created_at)}{dishes ? ` · ${t('plan.nDishes').replace('{n}', dishes)}` : ''} · {t('plan.bought').replace('{n}', done).replace('{all}', all)}</span>
              </span>
              <span className="text-muted">→</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function ListModal({ list, onChange, onClose }) {
  const { t, lang, pick } = useI18n()
  const [view, setView] = useState('menu') // 先看这周的菜谱，点「查看清单」看购物清单
  // 旧记录没有存菜单：按日期范围现场读取
  const live = useAsync(() => ((list.menu || []).length || !list.from_day ? Promise.resolve(null) : listPlan(list.from_day, list.to_day).catch(() => [])), [list.id])
  const menu = (list.menu || []).length ? list.menu : (live.data || []).map((e) => ({ day: e.day, slot: e.slot, id: e.item_id, title: e.item.title, cover: e.item.cover_url, minutes: e.item.recipe?.minutes }))
  const menuDays = [...new Set(menu.map((m) => m.day))].sort()
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    const after = () => document.body.classList.remove('print-list')
    window.addEventListener('keydown', k); window.addEventListener('afterprint', after)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('afterprint', after); after() }
  }, [onClose])
  const toggle = (key) => {
    const set = new Set(list.checked || [])
    set.has(key) ? set.delete(key) : set.add(key)
    const checked = [...set]
    onChange({ ...list, checked })
    updateShoppingList(list.id, { checked }).catch(() => {})
  }
  const rename = async () => {
    const name = window.prompt(t('plan.listName'), list.name)
    if (!name || !name.trim() || name.trim() === list.name) return
    await updateShoppingList(list.id, { name: name.trim().slice(0, 80) }); onChange({ ...list, name: name.trim().slice(0, 80) })
  }
  const remove = async () => {
    if (!window.confirm(t('plan.deleteAsk').replace('{name}', list.name))) return
    await deleteShoppingList(list.id); onChange({ id: list.id, deleted: true }); onClose()
  }
  const print = () => { document.body.classList.add('print-list'); setTimeout(() => window.print(), 30) }
  // 每样食材：排行榜第一名的商品 → 购买按钮；按总用量算要买几包
  const ids = [...new Set(list.items.map((x) => x.id).filter(Boolean))].sort()
  const rank = useAsync(() => getIngredientRankings(ids).catch(() => new Map()), [ids.join(',')])
  const money = (v) => new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 }).format(Math.round(v))
  const buyOf = (x) => {
    const best = x.id && rank.data?.get(x.id)?.[0]
    const prod = best?.product, url = prod?.product?.affiliate_url
    if (!url) return null
    const price = Number(prod.product.price) || 0
    const pkg = best.package_grams ? { kind: 'mass', value: Number(best.package_grams) } : parsePackage(Object.values(prod.title || {}).join(' ') + ' ' + (prod.product.specs?.package || ''))
    let packs = 1
    if (pkg?.kind === 'mass' && x.mass && pkg.value) packs = Math.max(1, Math.ceil(x.mass / pkg.value))
    else if (pkg?.kind === 'count' && x.count && pkg.value) packs = Math.max(1, Math.ceil(x.count / pkg.value))
    return { url, price, packs, label: PLATFORM_LABEL[platformOf(url)] || 'Buy' }
  }
  const buys = Object.fromEntries(list.items.map((x) => [x.key, buyOf(x)]))
  const toBuy = list.items.filter((x) => !(list.checked || []).includes(x.key) && buys[x.key]?.price)
  const total = toBuy.reduce((a, x) => a + buys[x.key].price * buys[x.key].packs, 0)
  const range = list.from_day && list.to_day ? `${parse(list.from_day).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })} – ${parse(list.to_day).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })}` : ''
  const left = list.items.length - (list.checked || []).length
  return createPortal(
    <div id="list-print" className="fixed inset-0 z-[60] bg-ink/40 grid place-items-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="list-title" onClick={(e) => e.stopPropagation()}
        className="list-sheet w-full max-w-xl max-h-[88vh] overflow-y-auto bg-[#FBFAF6] rounded-2xl shadow-2xl">
        <div className="sticky top-0 bg-[#FBFAF6] flex items-center justify-end gap-1 px-3 pt-3 no-print">
          {view === 'menu'
            ? <button onClick={() => setView('shop')} className="h-11 flex-1 sm:flex-none sm:px-6 justify-center whitespace-nowrap px-4 rounded-lg bg-primary text-white text-[15px] font-medium inline-flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></svg>{t('plan.viewList')}
              </button>
            : <button onClick={() => setView('menu')} className="h-11 flex-1 sm:flex-none sm:px-6 justify-center whitespace-nowrap px-4 rounded-lg border border-line bg-white text-[15px] inline-flex items-center gap-2">← {t('plan.viewMenu')}</button>}
          <button onClick={print} className="icon-btn shrink-0 sm:mr-auto" aria-label={t('plan.print')} data-tip={t('plan.print')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>
          </button>
          <button onClick={rename} className="icon-btn" aria-label={t('plan.rename')} data-tip={t('plan.rename')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg></button>
          <button onClick={remove} className="icon-btn" aria-label={t('plan.deleteList')} data-tip={t('plan.deleteList')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg></button>
          <button onClick={onClose} className="icon-btn text-[22px]" aria-label={t('plan.close')} data-tip={t('plan.close')}>×</button>
        </div>
        {view === 'menu' ? (
        <div className="px-6 sm:px-8 pb-8 pt-2">
          <p className="eyebrow">0.0_Cook · {t('plan.weekMenu')}</p>
          <h2 id="list-title" className="font-serif text-[30px] leading-tight mt-2">{list.name}</h2>
          <p className="mt-1 text-[14px] text-muted">{range}{range && ' · '}{t('plan.nDishes').replace('{n}', menu.length)}</p>
          {live.loading && !menu.length ? <p className="mt-6 text-muted">{t('common.loading')}</p> : !menu.length ? <p className="mt-6 text-muted">{t('plan.emptyPlan')}</p> : (
            <ol className="mt-5 border-t border-line">
              {menuDays.map((d) => (
                <li key={d} className="py-4 border-b border-line flex gap-4">
                  <span className="w-12 shrink-0 text-center">
                    <span className="block text-[12px] text-muted">{parse(d).toLocaleDateString(locale(lang), { weekday: 'short' })}</span>
                    <span className="block font-serif text-[24px] leading-tight">{parse(d).getDate()}</span>
                  </span>
                  <ul className="flex-1 min-w-0 grid gap-2">
                    {menu.filter((m) => m.day === d).sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot)).map((m, k) => (
                      <li key={m.id + k} className="flex items-center gap-3">
                        {m.cover ? <img src={imgUrl(m.cover)} alt="" className="w-12 h-9 rounded object-cover shrink-0" /> : <span className="w-12 h-9 rounded bg-card shrink-0" />}
                        <a href={`${import.meta.env.BASE_URL}#/recipes/${m.id}`} className="flex-1 min-w-0 text-[16px] leading-snug hover:text-primary">{pick(m.title)}</a>
                        <span className="text-[12px] text-muted whitespace-nowrap">{t('plan.' + m.slot)}{m.minutes ? ` · ${m.minutes} min` : ''}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </div>
        ) : (
        <div className="px-6 sm:px-8 pb-8 pt-2">
          <p className="eyebrow">0.0_Cook · {t('plan.shopping')}</p>
          <h2 id="list-title" className="font-serif text-[30px] leading-tight mt-2">{list.name}</h2>
          <p className="mt-1 text-[14px] text-muted">{range}{range && ' · '}{t('plan.left').replace('{n}', left).replace('{all}', list.items.length)}</p>
          <ul className="mt-5 border-t border-line">
            {list.items.map((x) => {
              const done = (list.checked || []).includes(x.key)
              return (
                <li key={x.key} className="flex items-center gap-3 py-3 border-b border-line">
                  <input type="checkbox" checked={done} onChange={() => toggle(x.key)} className="w-5 h-5 accent-[#C9532F] shrink-0" aria-label={x.label} />
                  <span className={`flex-1 min-w-0 text-[16px] ${done ? 'line-through text-muted' : ''}`}>
                    {x.label}{x.n > 1 && <span className="ml-2 text-[12px] text-muted">· {t('plan.inN').replace('{n}', x.n)}</span>}
                  </span>
                  <span className={`font-mono text-[14px] tabular-nums whitespace-nowrap ${done ? 'text-muted' : ''}`}>{x.qty}</span>
                  {buys[x.key] && (
                    <a href={buys[x.key].url} target="_blank" rel="sponsored noopener noreferrer"
                      className={`no-print shrink-0 inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full text-[13px] whitespace-nowrap ${done ? 'bg-line text-muted' : 'bg-primary text-white hover:brightness-95'}`}>
                      {buys[x.key].label}{buys[x.key].price ? <span className="opacity-90">{money(buys[x.key].price)}</span> : null}{buys[x.key].packs > 1 && <span>×{buys[x.key].packs}</span>}
                    </a>
                  )}
                </li>
              )
            })}
          </ul>
          {total > 0 && (
            <div className="mt-5 flex items-baseline justify-between gap-4">
              <span className="text-[14px] text-muted">{t('plan.buyTotal').replace('{n}', toBuy.length)}</span>
              <span className="font-serif text-[26px] text-primary whitespace-nowrap">≈ {money(total)}</span>
            </div>
          )}
          {Object.values(buys).some(Boolean) && <p className="mt-3 text-[12px] text-muted no-print">{t('ingredient.affiliateNote')}</p>}
        </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

// —— 右边：一周计划（设计稿：‹ 日期范围 ▾ › + 每天一行 + 生成购物清单 / 打印）——
export function CookPlanBody({ compact = false }) {
  const { t, pick, lang } = useI18n()
  const { user } = useAuth()
  const [sp, setSp] = useSearchParams()
  const from = /^\d{4}-\d\d-\d\d$/.test(sp.get('from') || '') ? sp.get('from') : monday()
  const to = /^\d{4}-\d\d-\d\d$/.test(sp.get('to') || '') && sp.get('to') >= from ? sp.get('to') : addDays(from, 6)
  const setRange = (a, b) => { const n = new URLSearchParams(sp); n.set('from', a); n.set('to', b); setSp(n, { replace: true }) }
  const [tick, setTick] = useState(0)
  const plan = useAsync(() => (user ? listPlan(from, to) : Promise.resolve([])), [user?.id, from, to, tick])
  const [picker, setPicker] = useState(false)
  const [naming, setNaming] = useState(false)
  const [openId, setOpenId] = useState(null)
  const idx = useAsync(() => loadIngredientIndex(), [])
  const saved = useAsync(() => (user ? listShoppingLists().catch(() => null) : Promise.resolve([])), [user?.id])
  const [lists, setLists] = useState([])
  useEffect(() => { if (saved.data) setLists(saved.data) }, [saved.data])
  const [over, setOver] = useState(null)
  const [msg, setMsg] = useState('')
  const len = diffDays(from, to) + 1
  const days = Array.from({ length: len }, (_, i) => addDays(from, i))
  const today = ymd(new Date())
  const [active, setActive] = useState(null)
  const [sheet, setSheet] = useState(false) // 手机：点日期后底部弹出这一天的菜
  // 一开始不选日期：先点右边的日期，再点菜谱卡片上的 +
  const activeDay = active && active >= from && active <= to ? active : null
  const entries = plan.data || []
  const reload = () => setTick((x) => x + 1)
  const say = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2200) }
  const dLabel = (d) => parse(d).toLocaleDateString(locale(lang), { month: 'numeric', day: 'numeric', weekday: 'short' })

  if (!user) return <p className="card p-6 text-center"><Link to="/login" className="text-primary hover:underline">{t('plan.login')}</Link></p>
  if (plan.error) return <p className="card p-6 text-muted">{t('plan.needSql')}</p>

  const add = async (day, { id, servings, slot }) => {
    // 同一天同一道菜只加一次
    if (entries.some((e) => e.day === day && e.item_id === id)) { say(t('plan.already').replace('{d}', dLabel(day))); return }
    try {
      await addPlanEntry({ day, slot, item_id: id, servings: Number(servings) || 2, position: entries.filter((e) => e.day === day && e.slot === slot).length })
      reload(); say(t('plan.addedTo').replace('{d}', dLabel(day)).replace('{s}', t('plan.' + slot)))
    } catch (e) { say(e.message) }
  }
  const move = async (e, day) => { await updatePlanEntry(e.id, { day }); reload() }
  const cycleSlot = async (e) => { await updatePlanEntry(e.id, { slot: SLOTS[(SLOTS.indexOf(e.slot) + 1) % 3] }); reload() }
  const remove = async (e) => { await deletePlanEntry(e.id); reload() }
  const copyPrev = async () => {
    if (entries.length && !window.confirm(t('plan.copyAsk'))) return
    try { const n = await copyPlan(addDays(from, -len), addDays(to, -len), len); say(n ? t('plan.copied').replace('{n}', n) : t('plan.copyNone')); reload() } catch (e) { say(e.message) }
  }
  const onDrop = (day) => (ev) => {
    ev.preventDefault(); setOver(null)
    try {
      const d = JSON.parse(ev.dataTransfer.getData('text/plain'))
      if (d.entry) {
        const e = entries.find((x) => x.id === d.entry)
        if (e && e.day !== day) { if (entries.some((x) => x.day === day && x.item_id === e.item_id)) say(t('plan.already').replace('{d}', dLabel(day))); else move(e, day) }
      } else add(day, d)
    } catch { /* 不是菜谱 */ }
  }
  const rangeText = `${parse(from).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })} – ${parse(to).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })}`
  const miniCards = (list) => (
    <div className="flex flex-wrap gap-2.5">
      {list.map((e) => (
        <div key={e.id} draggable onDragStart={(ev) => ev.dataTransfer.setData('text/plain', JSON.stringify({ entry: e.id }))} className="group relative w-[76px] cursor-grab">
          <Link to={`/recipes/${e.item.id}`} draggable={false} title={pick(e.item.title)}><PaperCard r={e.item} small /></Link>
          <button onClick={() => remove(e)} aria-label={t('plan.remove')} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-ink text-white text-[14px] leading-none grid place-items-center lg:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 no-print">×</button>
          <button onClick={() => cycleSlot(e)} title={t('plan.changeSlot')} className="mt-1 w-full text-[11px] text-muted hover:text-primary">{t('plan.' + e.slot)}</button>
        </div>
      ))}
    </div>
  )
  const activeList = () => sorted(entries.filter((e) => e.day === activeDay))
  const sorted = (list) => [...list].sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || a.position - b.position)

  return (
    <div className="plan-page">
      <p className="hidden print:block font-serif text-[22px] mb-3">My Cook Plan · {rangeText}</p>
      <ListIndex lists={lists} onOpen={setOpenId} />
      <div className="flex gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] lg:gap-10 items-start relative">
        <RecipeGrid onAdd={(r) => { if (!activeDay) { say(t('plan.pickDayFirst')); return } add(activeDay, { id: r.id, servings: r.recipe?.servings, slot: slotOf(r) }) }} activeLabel={activeDay ? dLabel(activeDay) : t('plan.pickDayFirst')}
          onTouchDrop={(day, r) => { setActive(day); add(day, { id: r.id, servings: r.recipe?.servings, slot: slotOf(r) }) }} setOver={setOver} />

        <aside aria-label={t('plan.title')} className={`w-[64px] shrink-0 sticky top-[88px] p-1.5 lg:w-full lg:min-w-0 lg:top-[124px] lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto lg:p-5 border border-line rounded-2xl bg-white print:static print:w-full print:border-0 print:p-0 print:max-w-none print:max-h-none`}>
          <div className="hidden lg:flex items-center gap-1.5 no-print">
            <button onClick={() => setRange(addDays(from, -len), addDays(to, -len))} aria-label={t('plan.prev')} className="w-9 h-9 rounded-full text-muted text-[18px] hover:bg-bg">‹</button>
            <button onClick={() => setPicker((x) => !x)} aria-expanded={picker} className="flex-1 h-11 rounded-full border border-line bg-bg text-[16px] font-medium flex items-center justify-center gap-2">
              {rangeText} <span className="text-[12px] text-muted">▾</span>
            </button>
            <button onClick={() => setRange(addDays(from, len), addDays(to, len))} aria-label={t('plan.next')} className="w-9 h-9 rounded-full text-muted text-[18px] hover:bg-bg">›</button>
          </div>

          {/* 手机：右边一列只放日期数字；长按左边的卡片拖到日期上，点日期看这一天的菜 */}
          <div className="lg:hidden print:hidden flex flex-col items-stretch">
            <button onClick={() => setRange(addDays(from, -len), addDays(to, -len))} aria-label={t('plan.prev')} className="h-7 text-muted text-[16px] leading-none">‹</button>
            <button onClick={() => setPicker((x) => !x)} aria-expanded={picker} className="py-1 rounded-lg bg-bg text-[11px] leading-tight tabular-nums">
              {parse(from).getMonth() + 1}/{parse(from).getDate()}<br />{parse(to).getMonth() + 1}/{parse(to).getDate()}
            </button>
            <button onClick={() => setRange(addDays(from, len), addDays(to, len))} aria-label={t('plan.next')} className="h-7 text-muted text-[16px] leading-none">›</button>
            {days.map((d) => {
              const dt = parse(d), n = entries.filter((e) => e.day === d).length, on = d === activeDay
              return (
                <button key={d} data-day={d} onClick={() => { if (on) setSheet(true); else setActive(d) }} aria-pressed={on}
                  className={`mt-1 py-2 rounded-xl text-center border transition-colors ${on ? 'bg-primary border-primary text-white' : over === d ? 'bg-[#F6E3D3] border-primary' : 'border-transparent'}`}>
                  <span className={`block text-[11px] ${on ? 'text-white/85' : 'text-muted'}`}>{dt.toLocaleDateString(locale(lang), { weekday: 'short' })}</span>
                  <span className={`block font-serif text-[22px] leading-tight ${!on && d === today ? 'text-primary' : ''}`}>{dt.getDate()}</span>
                  <span className="flex justify-center gap-0.5 h-1.5 mt-0.5">{Array.from({ length: Math.min(n, 3) }, (_, i) => <i key={i} className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-white' : 'bg-primary'}`} />)}</span>
                </button>
              )
            })}
            <button onClick={() => { if (!entries.length) { say(t('plan.emptyPlan')); return } if (saved.data === null) { say(t('plan.needSql17')); return } setNaming(true) }}
              aria-label={t('plan.makeList')} className="mt-2 h-11 rounded-xl bg-primary text-white grid place-items-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></svg>
            </button>
          </div>
          <ol className="mt-4 list-none p-0 hidden lg:block print:block">
            {days.map((d) => {
              const dt = parse(d)
              const list = sorted(entries.filter((e) => e.day === d))
              const isActive = d === activeDay
              return (
                <li key={d} onDragOver={(e) => { e.preventDefault(); setOver(d) }} onDragLeave={() => setOver((o) => (o === d ? null : o))} onDrop={onDrop(d)}
                  className={`flex gap-3.5 py-3.5 px-1 border-t border-line plan-day ${over === d ? 'bg-[#F6E3D3]/60' : ''}`}>
                  <button onClick={() => setActive(d)} className={`w-12 shrink-0 self-start py-1.5 text-center rounded-xl ${isActive ? 'bg-primary text-white' : 'hover:bg-bg'}`} aria-pressed={isActive} title={t('plan.selectDay')}>
                    <div className={`text-[12px] ${isActive ? 'text-white/85' : 'text-muted'}`}>{dt.toLocaleDateString(locale(lang), { weekday: 'short' })}</div>
                    <div className={`font-serif text-[24px] leading-tight ${!isActive && d === today ? 'text-primary' : ''}`}>{dt.getDate()}</div>
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5 justify-center">
                    {list.length > 0 && miniCards(list)}
                    {(!list.length || isActive) && <button onClick={() => setActive(d)} className={`h-[30px] rounded-lg border border-dashed text-[13px] no-print ${isActive ? 'border-primary text-primary' : 'border-[#D9CDBE] text-muted'}`}>
                      {isActive ? t('plan.dropActive') : t('plan.drop')}
                    </button>}
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="mt-2 hidden lg:flex gap-2 no-print">
            <button onClick={() => { if (!entries.length) { say(t('plan.emptyPlan')); return } if (saved.data === null) { say(t('plan.needSql17')); return } setNaming(true) }}
              className="flex-1 h-12 rounded-lg bg-primary text-white text-[15px] font-medium">{t('plan.makeList')}</button>
            <button onClick={() => window.print()} aria-label={t('plan.print')} title={t('plan.print')} className="w-12 h-12 rounded-lg border border-line bg-white grid place-items-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>
            </button>
          </div>
          <button onClick={copyPrev} className="mt-3 hidden lg:inline text-[13px] text-muted hover:text-ink underline-offset-4 hover:underline no-print">{t('plan.copyPrev').replace('{n}', len)}</button>
          {msg && <p className="mt-2 text-[14px] text-primary no-print max-lg:fixed max-lg:z-50 max-lg:bottom-6 max-lg:left-1/2 max-lg:-translate-x-1/2 max-lg:m-0 max-lg:whitespace-nowrap max-lg:bg-ink max-lg:text-white max-lg:px-4 max-lg:py-2.5 max-lg:rounded-full max-lg:shadow-lg" role="status">{msg}</p>}
        </aside>

        {picker && <RangePicker from={from} to={to} onApply={setRange} onClose={() => setPicker(false)} />}
      </div>
      {sheet && (
        <div className="lg:hidden fixed inset-0 z-40 no-print" onClick={() => setSheet(false)}>
          <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-2xl shadow-[0_-8px_30px_rgba(32,25,20,.15)] p-5 pb-8" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={activeDay ? dLabel(activeDay) : ''}>
            <div className="flex items-center justify-between">
              <p className="font-serif text-[22px]">{activeDay && dLabel(activeDay)}</p>
              <button onClick={() => setSheet(false)} className="w-9 h-9 rounded-full text-[20px] text-muted" aria-label="Close">×</button>
            </div>
            <div className="mt-3 max-h-[45vh] overflow-y-auto">{activeList().length ? miniCards(activeList()) : <p className="text-[14px] text-muted">{t('plan.mobileHint')}</p>}</div>
            <button onClick={copyPrev} className="mt-4 text-[13px] text-muted underline underline-offset-4">{t('plan.copyPrev').replace('{n}', len)}</button>
          </div>
        </div>
      )}
      {openId && lists.find((x) => x.id === openId) && (
        <ListModal list={lists.find((x) => x.id === openId)} onClose={() => setOpenId(null)}
          onChange={(l) => setLists((a) => (l.deleted ? a.filter((x) => x.id !== l.id) : a.map((x) => (x.id === l.id ? l : x))))} />
      )}
      {naming && (
        <SaveListDialog defaultName={rangeText} count={buildShopping(entries, idx.data, lang).length} onClose={() => setNaming(false)}
          onSave={async (name) => {
            const items = buildShopping(entries, idx.data, lang).map((x) => ({ key: x.key, id: x.id, label: x.label, qty: fmtQty(x, t), n: x.recipes.size, mass: Math.round(x.mass) || 0, count: Math.round(x.count * 10) / 10 || 0 }))
            const menu = sorted(entries).sort((a, b) => a.day.localeCompare(b.day)).map((e) => ({ day: e.day, slot: e.slot, id: e.item_id, title: e.item.title, cover: e.item.cover_url, minutes: e.item.recipe?.minutes || null }))
            const row = await saveShoppingList({ name, from_day: from, to_day: to, items, menu })
            setLists((a) => [row, ...a]); setNaming(false); setOpenId(row.id)
          }} />
      )}
    </div>
  )
}

export default function CookPlan() {
  const { t } = useI18n()
  useEffect(() => { document.title = 'My Cook Plan · 0.0_Cook' }, [])
  return (
    <main className="max-w-[1184px] mx-auto px-4 sm:px-12 pt-10 sm:pt-14 pb-24">
      <p className="eyebrow no-print">My Cook Plan</p>
      <h1 className="font-serif font-medium text-[40px] sm:text-[56px] leading-[1.1] mt-2.5 no-print">My Cook Plan</h1>
      <p className="mt-3 font-serif italic text-[18px] text-muted no-print"><span className="max-lg:hidden">{t('plan.sub')}</span><span className="lg:hidden">{t('plan.subMobile')}</span></p>
      <div className="mt-10"><CookPlanBody /></div>
    </main>
  )
}

// 菜谱页「加入计划」：选日期 + 早餐/正餐/点心
export function AddToPlan({ item }) {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(() => ymd(new Date()))
  const [slot, setSlot] = useState('main')
  const [msg, setMsg] = useState('')
  if (!user) return null
  const save = async () => {
    try {
      if ((await listPlan(day, day)).some((e) => e.item_id === item.id)) { setMsg(t('plan.already').replace('{d}', parse(day).toLocaleDateString(locale(lang), { month: 'numeric', day: 'numeric', weekday: 'short' }))); return }
      const full = item.recipe ? item : await getItem(item.id)
      await addPlanEntry({ day, slot, item_id: item.id, servings: Number(full.recipe?.servings) || 2 })
      setMsg(t('plan.added')); setTimeout(() => { setOpen(false); setMsg('') }, 1200)
    } catch (e) { setMsg(e.message) }
  }
  return (
    <div className="relative no-print">
      <button onClick={() => setOpen((x) => !x)} className={`icon-btn ${open ? 'is-on' : ''}`} aria-expanded={open} aria-label={t('plan.addTo')} data-tip={open ? undefined : t('plan.addTo')}><CalendarPlusIcon /></button>
      {open && <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} aria-hidden />}
      {open && (
        <div className="absolute z-30 mt-2 left-0 card shadow-xl p-4 w-72 grid gap-3">
          <label className="grid gap-1 text-[14px]"><span className="text-muted">{t('plan.day')}</span>
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2" />
          </label>
          <div className="flex gap-2">
            {SLOTS.map((s) => <button key={s} onClick={() => setSlot(s)} className={`flex-1 h-9 rounded-full text-[14px] border ${slot === s ? 'bg-ink text-white border-ink' : 'border-line bg-white'}`}>{t('plan.' + s)}</button>)}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={save} disabled={!day} className="btn-primary min-h-10 text-[15px]">{t('plan.addConfirm')}</button>
            <Link to={`/plan`} className="text-[14px] text-muted hover:underline">{t('plan.open')}</Link>
          </div>
          {msg && <p className="text-[14px] text-muted">{msg}</p>}
        </div>
      )}
    </div>
  )
}
