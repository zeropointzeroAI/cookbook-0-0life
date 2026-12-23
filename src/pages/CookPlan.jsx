import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listPlan, addPlanEntry, updatePlanEntry, deletePlanEntry, copyPlan, ymd, listPlanChecks, setPlanCheck, listItems, listUserBookmarks, getItem, imgUrl } from '../lib/api.js'
import { loadIngredientIndex, parseLine, segment } from '../lib/ingredients.js'
import { toBase, parseAmount } from '../lib/cost.js'

// My Cook Plan：一列排下来的每日计划（早餐 / 正餐 / 点心）+ 像订机票一样选日期范围 + 自动汇总购物清单 + 打印 + 复制上一段
export const SLOTS = ['breakfast', 'main', 'snack']
const DAY = 86400000
const parse = (s) => new Date(s + 'T00:00:00')
const addDays = (s, n) => ymd(new Date(parse(s).getTime() + n * DAY))
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY)
const monday = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x) }
const locale = (lang) => (lang === 'zh' ? 'zh-CN' : lang === 'ko' ? 'ko-KR' : 'en-US')

// —— 日期范围选择（机票式：先点出发日，再点返回日）——
function RangePicker({ from, to, onChange }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => from.slice(0, 7))
  const [start, setStart] = useState(null) // 点了第一下、还没点第二下
  const [hover, setHover] = useState(null)
  const fmt = (s) => parse(s).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric', weekday: 'short' })
  const today = ymd(new Date())
  const pick = (d) => {
    if (!start) { setStart(d); return }
    let a = start, b = d
    if (b < a) [a, b] = [b, a]
    if (diffDays(a, b) > 30) b = addDays(a, 30)
    setStart(null); setOpen(false); onChange(a, b)
  }
  const preset = (a, b) => { setStart(null); setOpen(false); onChange(a, b) }
  const months = [month, ymd(new Date(parse(month + '-01').getFullYear(), parse(month + '-01').getMonth() + 1, 1)).slice(0, 7)]
  const inRange = (d) => {
    const a = start || from, b = start ? (hover || start) : to
    const [x, y] = a <= b ? [a, b] : [b, a]
    return d >= x && d <= y
  }
  const shiftMonth = (n) => { const m = parse(month + '-01'); setMonth(ymd(new Date(m.getFullYear(), m.getMonth() + n, 1)).slice(0, 7)) }
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(lang), { weekday: 'narrow' }))

  return (
    <div className="relative no-print">
      <button onClick={() => { setOpen((x) => !x); setMonth(from.slice(0, 7)) }} className="w-full sm:w-auto grid grid-cols-[1fr_auto_1fr] items-center gap-3 card px-4 py-3 text-left hover:bg-white" aria-expanded={open}>
        <span><span className="block text-[12px] text-muted">{t('plan.from')}</span><span className="block text-[17px]">{fmt(from)}</span></span>
        <span className="text-muted" aria-hidden>→</span>
        <span><span className="block text-[12px] text-muted">{t('plan.to')}</span><span className="block text-[17px]">{fmt(to)}</span></span>
      </button>
      {open && <div className="fixed inset-0 z-20" onClick={() => { setOpen(false); setStart(null) }} aria-hidden />}
      {open && (
        <div className="absolute z-30 mt-2 left-0 card shadow-xl p-4 w-[min(92vw,640px)]">
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline min-h-9 text-[14px]" onClick={() => preset(monday(), addDays(monday(), 6))}>{t('plan.thisWeek')}</button>
            <button className="btn-outline min-h-9 text-[14px]" onClick={() => preset(addDays(monday(), 7), addDays(monday(), 13))}>{t('plan.nextWeek')}</button>
            <button className="btn-outline min-h-9 text-[14px]" onClick={() => preset(today, addDays(today, 6))}>{t('plan.next7')}</button>
          </div>
          <p className="mt-3 text-[13px] text-muted">{start ? t('plan.pickEnd') : t('plan.pickStart')}</p>
          <div className="mt-2 flex items-center justify-between">
            <button className="w-9 h-9 rounded-full hover:bg-bg" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
            <button className="w-9 h-9 rounded-full hover:bg-bg" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-6">
            {months.map((m, mi) => {
              const first = parse(m + '-01')
              const lead = (first.getDay() + 6) % 7
              const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
              return (
                <div key={m} className={mi === 1 ? 'hidden sm:block' : ''}>
                  <p className="text-center text-[15px] font-medium mb-2">{first.toLocaleDateString(locale(lang), { year: 'numeric', month: 'long' })}</p>
                  <div className="grid grid-cols-7 text-center text-[12px] text-muted mb-1">{weekdays.map((w, i) => <span key={i}>{w}</span>)}</div>
                  <div className="grid grid-cols-7 gap-y-1">
                    {Array.from({ length: lead }, (_, i) => <span key={'b' + i} />)}
                    {Array.from({ length: n }, (_, i) => {
                      const d = `${m}-${String(i + 1).padStart(2, '0')}`
                      const on = inRange(d)
                      const edge = d === (start || from) || (!start && d === to)
                      return (
                        <button key={d} onClick={() => pick(d)} onMouseEnter={() => setHover(d)}
                          className={`h-9 text-[14px] tabular-nums ${edge ? 'bg-ink text-white rounded-full' : on ? 'bg-primary/15' : 'hover:bg-bg rounded-full'} ${d === today && !edge ? 'font-semibold text-primary' : ''}`}>
                          {i + 1}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// —— 选菜谱：我的收藏 / 全部菜谱 + 搜索 ——
function RecipePicker({ onPick, onClose }) {
  const { t, pick } = useI18n()
  const { user } = useAuth()
  const [tab, setTab] = useState('saved')
  const [q, setQ] = useState('')
  const saved = useAsync(() => listUserBookmarks(user.id).then((l) => l.filter((x) => x.type === 'recipe')), [user.id])
  const all = useAsync(() => (tab === 'all' || q ? listItems({ type: 'recipe', limit: 300 }) : Promise.resolve(null)), [tab, !!q])
  useEffect(() => { if (saved.data && !saved.data.length) setTab('all') }, [saved.data])
  const src = (q || tab === 'all' ? all.data : saved.data) || []
  const needle = q.trim().toLowerCase()
  const list = needle ? src.filter((r) => JSON.stringify(r.title).toLowerCase().includes(needle)) : src
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 grid place-items-center p-4 no-print" onClick={onClose}>
      <div className="card bg-bg w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="p-4 border-b border-line grid gap-3">
          <div className="flex items-center justify-between">
            <p className="text-[18px] font-medium">{t('plan.pickRecipe')}</p>
            <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-card text-[20px]" aria-label="Close">×</button>
          </div>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('plan.search')} className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px]" />
          {!q && (
            <div className="flex gap-2">
              {['saved', 'all'].map((k) => (
                <button key={k} onClick={() => setTab(k)} className={`h-9 px-4 rounded-full text-[14px] border ${tab === k ? 'bg-ink text-white border-ink' : 'border-line bg-white'}`}>{t(k === 'saved' ? 'plan.saved' : 'plan.all')}</button>
              ))}
            </div>
          )}
        </div>
        <ul className="overflow-y-auto divide-y divide-line">
          {list.map((r) => (
            <li key={r.id}>
              <button onClick={() => onPick(r)} className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white">
                {r.cover_url ? <img src={imgUrl(r.cover_url)} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" /> : <span className="w-12 h-12 rounded-lg bg-card shrink-0" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] truncate">{pick(r.title)}</span>
                  {r.recipe?.minutes && <span className="block text-[13px] text-muted">{r.recipe.minutes} min · {t('plan.servingsN').replace('{n}', r.recipe?.servings || 2)}</span>}
                </span>
                <span className="text-primary text-[20px]" aria-hidden>+</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="px-4 py-8 text-center text-muted text-[15px]">{(saved.loading || all.loading) ? t('common.loading') : t('plan.noResult')}</li>}
        </ul>
      </div>
    </div>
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

function ShoppingList({ entries, from, to }) {
  const { t, lang } = useI18n()
  const idx = useAsync(() => loadIngredientIndex(), [])
  const [checks, setChecks] = useState(new Set())
  useEffect(() => { listPlanChecks().then(setChecks) }, [])
  const items = useMemo(() => buildShopping(entries, idx.data, lang), [entries, idx.data, lang])
  const ck = (k) => `${from}_${to}:${k}`
  const toggle = (k) => {
    const on = !checks.has(ck(k))
    setChecks((s) => { const n = new Set(s); on ? n.add(ck(k)) : n.delete(ck(k)); return n })
    setPlanCheck(ck(k), on).catch(() => {})
  }
  if (!entries.length) return null
  const left = items.filter((x) => !checks.has(ck(x.key))).length
  return (
    <section className="mt-12 plan-shopping">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-serif text-[30px] sm:text-[38px] leading-tight">{t('plan.shopping')}</h2>
        <p className="text-[14px] text-muted no-print">{t('plan.left').replace('{n}', left).replace('{all}', items.length)}</p>
      </div>
      <p className="mt-1 text-[14px] text-muted no-print">{t('plan.shoppingHint')}</p>
      <ul className="mt-4 card divide-y divide-line">
        {items.map((x) => {
          const done = checks.has(ck(x.key))
          return (
            <li key={x.key} className="flex items-center gap-3 px-4 py-3">
              <input type="checkbox" checked={done} onChange={() => toggle(x.key)} className="w-5 h-5 accent-[#C9532F] shrink-0" aria-label={x.label} />
              <span className={`flex-1 min-w-0 text-[16px] ${done ? 'line-through text-muted' : ''}`}>
                {x.id ? <a href={`${import.meta.env.BASE_URL}#/ingredients/${x.id}`} target="_blank" rel="noopener" className="hover:text-primary">{x.label}</a> : x.label}
                {x.recipes.size > 1 && <span className="ml-2 text-[12px] text-muted">· {t('plan.inN').replace('{n}', x.recipes.size)}</span>}
              </span>
              <span className={`font-mono text-[14px] tabular-nums whitespace-nowrap ${done ? 'text-muted' : ''}`}>{fmtQty(x, t)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// —— 一天一格：早餐 / 正餐 / 点心 ——
function DayCard({ day, entries, onAdd, onChange }) {
  const { t, pick, lang } = useI18n()
  const isToday = day === ymd(new Date())
  const d = parse(day)
  const step = async (e, n) => { await updatePlanEntry(e.id, { servings: Math.min(20, Math.max(1, e.servings + n)) }); onChange() }
  const remove = async (e) => { await deletePlanEntry(e.id); onChange() }
  return (
    <section className={`card overflow-hidden plan-day ${isToday ? 'ring-2 ring-primary/50' : ''}`}>
      <div className="flex items-baseline gap-3 px-4 sm:px-5 py-3 border-b border-line bg-bg/60">
        <span className="font-serif text-[24px] leading-none">{d.toLocaleDateString(locale(lang), { month: 'numeric', day: 'numeric' })}</span>
        <span className="text-[15px] text-muted">{d.toLocaleDateString(locale(lang), { weekday: 'long' })}</span>
        {isToday && <span className="ml-auto text-[12px] px-2 py-0.5 rounded-full bg-primary text-white">{t('plan.today')}</span>}
      </div>
      <div className="divide-y divide-line">
        {SLOTS.map((s) => {
          const list = entries.filter((e) => e.slot === s)
          return (
            <div key={s} className="grid grid-cols-[4.5rem_minmax(0,1fr)] sm:grid-cols-[6rem_minmax(0,1fr)] gap-3 px-4 sm:px-5 py-3 items-start">
              <span className="text-[14px] text-muted pt-2">{t('plan.' + s)}</span>
              <div className="grid gap-2">
                {list.map((e) => (
                  <div key={e.id} className="flex items-center gap-3">
                    {e.item.cover_url ? <img src={imgUrl(e.item.cover_url)} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0 no-print" /> : null}
                    <Link to={`/recipes/${e.item.id}`} className="flex-1 min-w-0 text-[16px] leading-snug hover:text-primary">{pick(e.item.title)}</Link>
                    <span className="flex items-center gap-1 shrink-0">
                      <button onClick={() => step(e, -1)} className="w-8 h-8 rounded-full border border-line hover:bg-white no-print" aria-label="−">−</button>
                      <span className="text-[13px] text-muted tabular-nums w-12 text-center">{t('plan.servingsN').replace('{n}', e.servings)}</span>
                      <button onClick={() => step(e, 1)} className="w-8 h-8 rounded-full border border-line hover:bg-white no-print" aria-label="+">+</button>
                      <button onClick={() => remove(e)} className="w-8 h-8 rounded-full text-muted hover:text-primary no-print" aria-label={t('plan.remove')}>×</button>
                    </span>
                  </div>
                ))}
                <button onClick={() => onAdd(day, s)} className="justify-self-start h-9 px-3 rounded-lg border border-dashed border-line text-[14px] text-muted hover:text-ink hover:bg-white no-print">+ {t('plan.add')}</button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function CookPlanBody({ compact = false }) {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const [sp, setSp] = useSearchParams()
  const from = /^\d{4}-\d\d-\d\d$/.test(sp.get('from') || '') ? sp.get('from') : monday()
  const to = /^\d{4}-\d\d-\d\d$/.test(sp.get('to') || '') && sp.get('to') >= from ? sp.get('to') : addDays(from, 6)
  const setRange = (a, b) => { const n = new URLSearchParams(sp); n.set('from', a); n.set('to', b); setSp(n, { replace: true }) }
  const [tick, setTick] = useState(0)
  const plan = useAsync(() => (user ? listPlan(from, to) : Promise.resolve([])), [user?.id, from, to, tick])
  const [adding, setAdding] = useState(null) // { day, slot }
  const [msg, setMsg] = useState('')
  const len = diffDays(from, to) + 1
  const days = Array.from({ length: len }, (_, i) => addDays(from, i))
  const entries = plan.data || []
  const reload = () => setTick((x) => x + 1)

  if (!user) return <p className="card p-6 text-center"><Link to="/login" className="text-primary hover:underline">{t('plan.login')}</Link></p>
  if (plan.error) return <p className="card p-6 text-muted">{t('plan.needSql')}</p>

  const onPick = async (r) => {
    const { day, slot } = adding
    setAdding(null)
    try {
      await addPlanEntry({ day, slot, item_id: r.id, servings: Number(r.recipe?.servings) || 2, position: entries.filter((e) => e.day === day && e.slot === slot).length })
      reload()
    } catch (e) { setMsg(e.message) }
  }
  const copyPrev = async () => {
    if (entries.length && !window.confirm(t('plan.copyAsk'))) return
    try {
      const n = await copyPlan(addDays(from, -len), addDays(to, -len), len)
      setMsg(n ? t('plan.copied').replace('{n}', n) : t('plan.copyNone')); reload()
    } catch (e) { setMsg(e.message) }
  }
  const rangeText = `${parse(from).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })} – ${parse(to).toLocaleDateString(locale(lang), { month: 'short', day: 'numeric' })}`

  return (
    <div className="plan-page">
      <p className="hidden print:block font-serif text-[22px] mb-3">My Cook Plan · {rangeText}</p>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between no-print">
        <RangePicker from={from} to={to} onChange={setRange} />
        <div className="flex flex-wrap gap-2">
          <button onClick={copyPrev} className="btn-outline min-h-11 text-[15px]">{t('plan.copyPrev').replace('{n}', len)}</button>
          <button onClick={() => window.print()} className="btn-outline min-h-11 text-[15px]">{t('plan.print')}</button>
        </div>
      </div>
      {msg && <p className="mt-3 text-[14px] text-muted no-print">{msg}</p>}
      <div className={`mt-6 grid gap-4 ${compact ? '' : 'max-w-3xl'}`}>
        {plan.loading && !plan.data ? <p className="text-muted">{t('common.loading')}</p>
          : days.map((d) => <DayCard key={d} day={d} entries={entries.filter((e) => e.day === d)} onAdd={(day, slot) => setAdding({ day, slot })} onChange={reload} />)}
      </div>
      <div className={compact ? '' : 'max-w-3xl'}><ShoppingList entries={entries} from={from} to={to} /></div>
      {adding && <RecipePicker onPick={onPick} onClose={() => setAdding(null)} />}
    </div>
  )
}

export default function CookPlan() {
  const { t } = useI18n()
  useEffect(() => { document.title = 'My Cook Plan · 0.0_Cook' }, [])
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-14">
      <p className="eyebrow no-print">My Cook Plan</p>
      <h1 className="font-serif text-[40px] sm:text-[56px] leading-none mt-2 mb-6 no-print">{t('plan.title')}</h1>
      <CookPlanBody />
    </main>
  )
}

// 菜谱页「加入计划」：选日期 + 早餐/正餐/点心
export function AddToPlan({ item }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(() => ymd(new Date()))
  const [slot, setSlot] = useState('main')
  const [msg, setMsg] = useState('')
  if (!user) return null
  const save = async () => {
    try {
      const full = item.recipe ? item : await getItem(item.id)
      await addPlanEntry({ day, slot, item_id: item.id, servings: Number(full.recipe?.servings) || 2 })
      setMsg(t('plan.added')); setTimeout(() => { setOpen(false); setMsg('') }, 1200)
    } catch (e) { setMsg(e.message) }
  }
  return (
    <div className="relative no-print">
      <button onClick={() => setOpen((x) => !x)} className="btn-outline min-h-11 text-[15px]" aria-expanded={open}>📅 {t('plan.addTo')}</button>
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
