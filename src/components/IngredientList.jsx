import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getIngredientRankings, imgUrl } from '../lib/api.js'
import { loadIngredientIndex, parseLine, segment, platformOf, PLATFORM_LABEL, DISCLOSURE_KO } from '../lib/ingredients.js'
import { scaleLine } from '../lib/scale.js'
import { lineCost } from '../lib/cost.js'
import { Price } from './Cards.jsx'
import { CloseIcon } from './Icons.jsx'
import { swapLine, allergenName } from '../lib/allergy.js'

const fmtAmount = (amount, factor) => (amount ? scaleLine(amount, factor) : '')

// 购买按钮：平台名 + 价格；没有链接就不显示
function BuyButton({ url, product, small }) {
  const { lang } = useI18n()
  if (!url) return null
  const pf = platformOf(url)
  const price = product?.product?.price
  const fmt = price ? new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : lang, { style: 'currency', currency: product.product.currency || 'KRW', maximumFractionDigits: 0 }).format(price) : ''
  return (
    <a href={url} target="_blank" rel="sponsored noopener noreferrer" onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-white whitespace-nowrap hover:brightness-95 ${small ? 'min-h-9 px-3 text-[13px]' : 'min-h-10 px-3.5 text-[14px]'}`}>
      {PLATFORM_LABEL[pf]}{fmt && <span className="opacity-90">{fmt}</span>}
    </a>
  )
}

// 食材小窗：电脑上贴着点击的词弹出；手机上从底部弹出
function IngredientPopover({ ing, ranking, anchor, onClose }) {
  const { t, pick } = useI18n()
  const ref = useRef(null)
  const [pos, setPos] = useState(null)
  const mobile = window.matchMedia('(max-width: 639px)').matches
  useLayoutEffect(() => {
    if (mobile || !anchor || !ref.current) return
    const r = anchor.getBoundingClientRect(), w = ref.current.offsetWidth, h = ref.current.offsetHeight
    let left = Math.min(Math.max(12, r.left), innerWidth - w - 12)
    let top = r.bottom + 8
    if (top + h > innerHeight - 12) top = Math.max(12, r.top - h - 8)
    setPos({ left, top })
  }, [anchor, mobile])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target) && e.target !== anchor) onClose() }
    const onScroll = () => { if (!mobile) onClose() }
    addEventListener('keydown', onKey); addEventListener('pointerdown', onDown); addEventListener('scroll', onScroll, { passive: true })
    ref.current?.focus()
    return () => { removeEventListener('keydown', onKey); removeEventListener('pointerdown', onDown); removeEventListener('scroll', onScroll) }
  }, [anchor, onClose, mobile])

  const name = pick(ing.name) || ing.name_key
  const other = ing.name?.en && ing.name.en !== name ? ing.name.en : ing.name_key !== name.toLowerCase() ? ing.name_key : ''
  const top3 = (ranking ?? []).slice(0, 3)
  const best = top3[0]
  const body = (
    <div ref={ref} tabIndex={-1} role="dialog" aria-label={name}
      className={mobile
        ? 'fixed left-0 right-0 bottom-0 z-[60] bg-card rounded-t-2xl p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,.2)] outline-none'
        : 'fixed z-[60] w-[320px] card p-4 shadow-xl outline-none'}
      style={mobile ? undefined : { left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}>
      {mobile && <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />}
      <div className="flex items-center gap-3">
        {ing.image_url
          ? <img src={imgUrl(ing.image_url)} alt="" className="w-14 h-14 rounded-full object-cover bg-bg border border-line" />
          : <span className="w-14 h-14 rounded-full bg-bg border border-line grid place-items-center font-serif text-xl text-muted">{name.slice(0, 1).toUpperCase()}</span>}
        <div className="min-w-0 flex-1">
          <p className="font-serif text-[22px] leading-tight truncate">{name}</p>
          {other && <p className="text-sm text-muted truncate">{other}</p>}
        </div>
        <button className="w-9 h-9 grid place-items-center text-muted" aria-label="Close" onClick={onClose}><CloseIcon width={18} /></button>
      </div>
      {ing.description && <p className="mt-3 text-[15px] text-muted leading-relaxed line-clamp-3">{ing.description}</p>}
      {top3.length > 0 && (
        <ol className="mt-3 grid gap-1.5">
          {top3.map((r, k) => (
            <li key={r.product.id}>
              <Link to={`/products/${r.product.id}`} onClick={onClose} className="flex items-center gap-2 text-[14px] hover:text-primary">
                <span className={`w-5 shrink-0 tabular-nums ${k === 0 ? 'text-primary' : 'text-muted'}`}>{k + 1}</span>
                <span className="truncate flex-1">{pick(r.product.title)}</span>
                <span className="text-muted shrink-0"><Price product={r.product.product} /></span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-4 flex gap-2">
        <Link to={`/ingredients/${ing.id}`} onClick={onClose} className="btn-outline flex-1 min-h-10 text-sm">{t('ingredient.detail')} →</Link>
        {best?.product?.product?.affiliate_url && <div className="flex-1 grid"><BuyButton url={best.product.product.affiliate_url} product={best.product} /></div>}
      </div>
    </div>
  )
  return mobile ? <><div className="fixed inset-0 z-[59] bg-ink/30" onClick={onClose} />{body}</> : body
}

// 英语在前、本国语言在后；只有一种语言时只显示那一种
export function enFirst(obj, lang) {
  const en = (obj?.en ?? '').trim()
  const nat = lang === 'en' ? '' : (obj?.[lang] ?? '').trim()
  if (en && nat && en !== nat) return [en, nat]
  return [en || nat || obj?.zh || obj?.ko || '', '']
}

// 每行按钮下面的小字：这次用掉多少钱
function CostNote({ c, money, t }) {
  if (!c || c.status !== 'ok') return null
  return <span className="text-[12px] text-muted whitespace-nowrap tabular-nums">{t('cost.row').replace('{v}', money(c.cost))}{c.packs > 1 ? ` · ×${c.packs}` : ''}</span>
}

// 一段名称：只有食材词有下划线；点一下在新标签页打开这个食材的详情页（菜谱页留着）
function Name({ parts }) {
  return parts.map((p, i) => p.id
    ? <a key={i} href={`${import.meta.env.BASE_URL}#/ingredients/${p.id}`} target="_blank" rel="noopener"
        className="underline decoration-dotted decoration-[1.5px] decoration-ink/60 underline-offset-[5px] hover:decoration-primary hover:text-primary">{p.text}</a>
    : <span key={i}>{p.text}</span>)
}

// 食材清单：份量一列、名称一列（只有食材词有下划线）、右侧购买按钮
// plan：每个食材行的过敏情况（见 lib/allergy.js planSwaps）；mine：显示「我的版本」
export default function IngredientList({ lines, factor, onProducts, plan, mine }) {
  const { t, lang } = useI18n()
  const idx = useAsync(() => loadIngredientIndex(), [])
  // 小组标题（如「用料」「腌肉料」）和普通食材行分开：rows 只放食材行
  const isGroup = (l) => l && typeof l === 'object' && l.group
  const entries = useMemo(() => { let i = 0; return lines.map((l) => (isGroup(l) ? { g: l.group } : { i: i++ })) }, [lines])
  const rows = useMemo(() => lines.filter((l) => !isGroup(l)).map(parseLine), [lines])
  // 每个食材行属于哪个小类别（第几个组标题之后；组标题前面的算第 0 组）
  const groupOf = useMemo(() => { const out = []; let g = -1; lines.forEach((l) => { if (isGroup(l)) g++; else out.push(Math.max(g, 0)) }); return out }, [lines])
  const groupNames = useMemo(() => lines.filter(isGroup).map((l) => l.group), [lines])
  const [have, setHave] = useState(() => new Set()) // 家里已有的小类别：不算进「第一次需要买齐」

  // 每行的名称切片 + 用到的食材
  const segs = useMemo(() => rows.map((r) => ({
    en: segment(r.en, idx.data), zh: segment(r.zh, idx.data), ko: segment(r.ko, idx.data),
  })), [rows, idx.data])
  const ids = useMemo(() => {
    const s = new Set()
    segs.forEach((x) => [...x.en, ...x.zh, ...x.ko].forEach((p) => p.id && s.add(p.id)))
    return [...s].sort()
  }, [segs])
  const rank = useAsync(() => getIngredientRankings(ids), [ids.join(',')])
  const [open, setOpen] = useState(null) // { id, anchor }

  const firstId = (k) => [...segs[k].en, ...segs[k].zh, ...segs[k].ko].find((p) => p.id)?.id
  const buyFor = (k) => {
    const r = rows[k]
    if (r.buy === false) return null
    if (r.buy?.url) return { url: r.buy.url, product: null }
    const id = firstId(k)
    const best = id && rank.data?.get(id)?.[0]
    return best?.product?.product?.affiliate_url ? { url: best.product.product.affiliate_url, product: best.product, packageGrams: best.package_grams } : null
  }
  // 我的版本里已替换的行：原食材的购买按钮不再适用
  const buys = rows.map((_, k) => (mine && plan?.[k]?.swap ? null : buyFor(k)))
  const buyKey = buys.map((b) => b?.product?.id || '').join(',')
  useEffect(() => { onProducts?.(buys.map((b) => b?.product).filter(Boolean)) }, [buyKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // 成本：这道菜实际用掉的钱（按用量占整包比例）+ 第一次要买齐的钱
  const money = (v) => new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : lang, { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 }).format(Math.round(v))
  const costs = rows.map((r, k) => {
    const b = buys[k]
    if (!b?.product) return null
    return lineCost({ amount: r.amount, unit: r.unit, factor, product: b.product, packageGrams: b.packageGrams, titleText: Object.values(b.product.title ?? {}).join(' ') })
  })
  const sumOf = (pick) => {
    let used = 0, buy = 0, ok = 0, unknown = 0
    const seen = new Set()
    costs.forEach((c, k) => {
      if (!c || !pick(k)) return
      if (c.status === 'ok') { used += c.cost; ok++ } else unknown++
      const id = buys[k].product.id
      if (seen.has(id)) return
      seen.add(id)
      if (c.price) buy += c.price * (c.packs || 1)
    })
    return { used, buy, ok, unknown }
  }
  const all = sumOf(() => true)
  // 「这次花费」照算所有用量；「第一次需要买齐」不算家里已有的类别
  const summary = { ...all, buy: sumOf((k) => !have.has(groupOf[k])).buy, missing: rows.length - costs.filter(Boolean).length }
  // 每个小类别各算一次（只列有价格的组）
  const groupCount = Math.max(groupNames.length, 1)
  const groupSums = Array.from({ length: groupCount }, (_, g) => ({ g, name: groupNames[g], ...sumOf((k) => groupOf[k] === g) })).filter((x) => x.ok + x.unknown > 0)
  const toggleHave = (g) => setHave((h) => { const n = new Set(h); n.has(g) ? n.delete(g) : n.add(g); return n })
  const pickIng = (id, anchor) => setOpen((o) => (o?.id === id && o.anchor === anchor ? null : { id, anchor }))
  const platforms = [...new Set(buys.filter(Boolean).map((b) => platformOf(b.url)))]

  return (
    <div className="card overflow-hidden">
      <ul className="divide-y divide-line">
        {entries.map((e, n) => {
          if (e.g) {
            const [main, sub] = enFirst(e.g, lang)
            return (
              <li key={`g${n}`} className="px-4 sm:px-5 pt-5 pb-2 bg-bg/60">
                <span className="font-serif text-[19px] sm:text-[21px] leading-tight">{main}{sub && ` | ${sub}`}</span>
              </li>
            )
          }
          const k = e.i
          const r = rows[k]
          // 中文、韩语界面：英语在前，本国语言小字在后（方便看不懂中文/韩语的孩子）
          const native = lang === 'zh' ? (r.zh ? 'zh' : null) : lang === 'ko' ? (r.ko ? 'ko' : r.zh ? 'zh' : null) : null
          const mainKey = r.en ? 'en' : native || 'zh'
          const subKey = mainKey === 'en' ? native : null
          const hit = plan?.[k]
          const sw = mine && hit?.swap ? swapLine(hit.swap, r, factor, lang) : null
          const alNames = hit ? hit.allergens.map((a) => allergenName(a, lang)).join('、') : ''
          if (sw) {
            const nl = lang === 'en' ? null : lang
            const nMain = sw.name?.en || sw.name?.[lang] || '', nSub = nl && sw.name?.[nl] && sw.name[nl] !== nMain ? sw.name[nl] : ''
            return (
              <li key={`l${n}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)] sm:grid-cols-[6rem_minmax(0,1fr)_auto] gap-x-3 items-start sm:items-center px-4 sm:px-5 py-3.5 bg-primary/[0.04]">
                <span className="font-mono text-[14px] sm:text-[15px] leading-tight tabular-nums text-primary">
                  {sw.amount}{sw.amount && sw.unit && <span className="opacity-70"> {sw.unit}</span>}
                </span>
                <span className="min-w-0 leading-snug">
                  <s className="block text-[13px] text-muted">{fmtAmount(r.amount, factor)}{r.unit && ` ${r.unit}`} {r[mainKey]}{subKey && r[subKey] ? ` | ${r[subKey]}` : ''}</s>
                  <span className="block text-[16px] sm:text-[17px] text-primary">{nMain}{nSub && ` | ${nSub}`}</span>
                </span>
                <span className="hidden sm:block"><span className="inline-block rounded-full bg-primary/10 text-primary text-[12px] px-2.5 py-1 whitespace-nowrap">{t('alg.swapped')}</span></span>
              </li>
            )
          }
          return (
            <li key={`l${n}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)] sm:grid-cols-[6rem_minmax(0,1fr)_auto] gap-x-3 items-start sm:items-center px-4 sm:px-5 py-3.5">
              <span className="font-mono text-[14px] sm:text-[15px] leading-tight tabular-nums">
                {fmtAmount(r.amount, factor)}{r.unit && <span className="text-muted"> {r.unit}</span>}
              </span>
              <span className="min-w-0 leading-snug">
                <span className="block text-[16px] sm:text-[17px]">
                  <Name parts={segs[k][mainKey]} onPick={pickIng} />
                  {subKey && <> | <Name parts={segs[k][subKey]} onPick={pickIng} /></>}
                </span>
                {hit && <span className="mt-1 inline-block rounded-full bg-primary/10 text-primary text-[12px] px-2.5 py-0.5">{t('alg.contains').replace('{a}', alNames)}{mine && !hit.swap && ` · ${t('alg.noSwap')}`}</span>}
                {buys[k] && <span className="sm:hidden mt-2 flex items-center gap-2 no-print"><BuyButton url={buys[k].url} product={buys[k].product} small /><CostNote c={costs[k]} money={money} t={t} /></span>}
              </span>
              <span className="no-print hidden sm:flex flex-col items-end gap-1">{buys[k] && <><BuyButton url={buys[k].url} product={buys[k].product} small /><CostNote c={costs[k]} money={money} t={t} /></>}</span>
            </li>
          )
        })}
      </ul>
      {summary.ok > 0 && (
        <div className="px-4 sm:px-5 py-4 border-t border-line bg-bg/60 no-print">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[13px] text-muted">{t('cost.used')}</p>
              <p className="font-serif text-[26px] sm:text-[30px] leading-tight text-primary">≈ {money(summary.used)}</p>
            </div>
            <div>
              <p className="text-[13px] text-muted">{t('cost.buy')}</p>
              <p className="font-serif text-[26px] sm:text-[30px] leading-tight">{money(summary.buy)}</p>
            </div>
          </div>
          {groupSums.length > 1 && (
            <div className="mt-4 rounded-lg border border-line bg-card divide-y divide-line">
              <p className="px-3 py-2 text-[13px] text-muted">{t('cost.byGroup')}</p>
              {groupSums.map((x) => {
                const off = have.has(x.g)
                const [main] = x.name ? enFirst(x.name, lang) : [t('cost.ungrouped')]
                return (
                  <label key={x.g} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 cursor-pointer">
                    <input type="checkbox" checked={off} onChange={() => toggleHave(x.g)} className="w-4 h-4 accent-[var(--color-primary,#C9532F)]" aria-label={t('cost.have')} />
                    <span className="min-w-0 truncate text-[15px]"><span className={off ? 'text-muted line-through' : ''}>{main}</span>{off && <span className="ml-2 text-[12px] text-muted">· {t('cost.have')}</span>}</span>
                    <span className={`text-right tabular-nums text-[14px] leading-tight ${off ? 'text-muted' : ''}`}>
                      <span className="block">≈ {money(x.used)}</span>
                      <span className="block text-[12px] text-muted">{t('cost.buyShort')} {money(x.buy)}</span>
                    </span>
                  </label>
                )
              })}
              <p className="px-3 py-2 text-[12px] text-muted">{t('cost.haveHint')}</p>
            </div>
          )}
          <p className="mt-2 text-[12px] text-muted leading-relaxed">
            {t('cost.how')}
            {summary.unknown > 0 && <> {t('cost.unknown').replace('{n}', String(summary.unknown))}</>}
            {summary.missing > 0 && <> {t('cost.missing').replace('{n}', String(summary.missing))}</>}
          </p>
        </div>
      )}
      {platforms.length > 0 && (
        <div className="px-4 sm:px-5 py-3 border-t border-line text-[13px] text-muted grid gap-1 no-print">
          <p>{t('ingredient.affiliateNote')}</p>
          {platforms.map((p) => <p key={p} lang="ko">{DISCLOSURE_KO[p]}</p>)}
        </div>
      )}
      {open && idx.data?.byId.get(open.id) && (
        <IngredientPopover ing={idx.data.byId.get(open.id)} ranking={rank.data?.get(open.id)} anchor={open.anchor} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
