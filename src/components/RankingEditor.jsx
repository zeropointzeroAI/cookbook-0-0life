import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { listRankings, listItems, listCategories, imgUrl } from '../lib/api.js'
import { ArrowUpIcon, ArrowDownIcon, TrashIcon, PlusIcon } from './Icons.jsx'

// 管理后台：排行榜（建榜、改名、选大品类、隐藏、挑产品、调整名次）
export default function RankingEditor() {
  const { t, pick } = useI18n()
  const [list, setList] = useState(null)
  const [products, setProducts] = useState([])
  const [cats, setCats] = useState([])
  const [edit, setEdit] = useState('zh')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const [r, p, c] = await Promise.all([listRankings({ all: true }), listItems({ limit: 500 }), listCategories('product')])
    setList(r.map((x) => ({ ...x, entries: x.items.map((e) => ({ product: e.product, note: e.note ?? {} })) })))
    setProducts(p); setCats(c)
  }
  useEffect(() => { load().catch((e) => setMsg(e.message)) }, [])

  const patch = (k, fn) => setList((all) => all.map((r, i) => (i === k ? fn({ ...r }) : r)))
  const moveEntry = (k, j, d) => patch(k, (r) => { const a = [...r.entries]; const to = j + d; if (to < 0 || to >= a.length) return r; [a[j], a[to]] = [a[to], a[j]]; r.entries = a; return r })
  const moveRanking = (k, d) => setList((all) => { const a = [...all]; const j = k + d; if (j < 0 || j >= a.length) return a; [a[k], a[j]] = [a[j], a[k]]; return a })

  const save = async () => {
    setBusy(true); setMsg('')
    try {
      for (const [i, r] of list.entries()) {
        const row = { title: r.title, blurb: r.blurb ?? {}, category_id: r.category_id || null, is_hidden: r.is_hidden, max_items: r.max_items || 8, position: i }
        let id = r.id
        if (id) { const { error } = await supabase.from('rankings').update(row).eq('id', id); if (error) throw error }
        else { const { data, error } = await supabase.from('rankings').insert(row).select('id').single(); if (error) throw error; id = data.id }
        const del = await supabase.from('ranking_items').delete().eq('ranking_id', id); if (del.error) throw del.error
        if (r.entries.length) {
          const { error } = await supabase.from('ranking_items').insert(r.entries.map((e, k) => ({ ranking_id: id, product_id: e.product.id, rank: k + 1, note: e.note ?? {} })))
          if (error) throw error
        }
      }
      await load(); setMsg(t('admin.saved'))
    } catch (e) { setMsg(t('common.error') + e.message) }
    setBusy(false)
  }

  const remove = async (k) => {
    const r = list[k]
    if (r.id && !window.confirm?.(t('rank.confirmDelete'))) return
    if (r.id) { const { error } = await supabase.from('rankings').delete().eq('id', r.id); if (error) { setMsg(t('common.error') + error.message); return } }
    setList((all) => all.filter((_, i) => i !== k))
  }

  if (!list) return <p className="text-muted mt-4">{t('common.loading')}</p>
  return (
    <div className="mt-4 grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">{t('admin.editLang')}</span>
        {LANGS.map((l) => (
          <button key={l.code} aria-pressed={edit === l.code} onClick={() => setEdit(l.code)}
            className={`min-h-10 px-4 rounded-full border text-sm ${edit === l.code ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{l.label}</button>
        ))}
      </div>

      {list.map((r, k) => {
        const inList = new Set(r.entries.map((e) => e.product.id))
        const options = products.filter((p) => !inList.has(p.id))
        return (
          <div key={r.id ?? `new-${k}`} className={`card p-5 grid gap-4 ${r.is_hidden ? 'opacity-70' : ''}`}>
            <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] gap-3 items-end">
              <label className="grid gap-1 text-sm">{t('rank.name')}
                <input className="input" value={r.title?.[edit] ?? ''} onChange={(e) => patch(k, (x) => { x.title = { ...(x.title || {}), [edit]: e.target.value }; return x })} />
              </label>
              <label className="grid gap-1 text-sm">{t('rank.category')}
                <select className="input" value={r.category_id ?? ''} onChange={(e) => patch(k, (x) => { x.category_id = e.target.value || null; return x })}>
                  <option value="">—</option>
                  {cats.map((c) => <option key={c.id} value={c.id}>{pick(c.name)}</option>)}
                </select>
              </label>
              <div className="flex gap-2">
                <button className="btn-outline px-3" aria-label="Up" onClick={() => moveRanking(k, -1)}><ArrowUpIcon /></button>
                <button className="btn-outline px-3" aria-label="Down" onClick={() => moveRanking(k, 1)}><ArrowDownIcon /></button>
                <button className="btn-outline px-3 text-primary" aria-label={t('admin.delete')} onClick={() => remove(k)}><TrashIcon /></button>
              </div>
            </div>
            <label className="grid gap-1 text-sm">{t('rank.blurb')}
              <textarea rows={3} className="input resize-y" value={r.blurb?.[edit] ?? ''} onChange={(e) => patch(k, (x) => { x.blurb = { ...(x.blurb || {}), [edit]: e.target.value }; return x })} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="w-5 h-5 accent-[var(--color-primary)]" checked={r.is_hidden} onChange={(e) => patch(k, (x) => { x.is_hidden = e.target.checked; return x })} /> {t('rank.hide')}
            </label>

            <ol className="grid gap-2">
              {r.entries.map((e, j) => (
                <li key={e.product.id} className="grid grid-cols-[3rem_3rem_minmax(0,1fr)_auto] gap-3 items-center rounded-lg border border-line px-3 py-2 bg-bg/50">
                  <span className="text-xl tabular-nums">{j + 1}</span>
                  {e.product.cover_url ? <img src={imgUrl(e.product.cover_url)} alt="" className="w-12 h-12 rounded object-cover" /> : <span className="w-12 h-12 rounded bg-line" />}
                  <div className="min-w-0 grid gap-1">
                    <span className="truncate">{pick(e.product.title)}</span>
                    <input className="input min-h-9 text-sm" placeholder={t('rank.reason')} value={e.note?.[edit] ?? ''}
                      onChange={(ev) => patch(k, (x) => { x.entries = x.entries.map((en, q) => (q === j ? { ...en, note: { ...(en.note || {}), [edit]: ev.target.value } } : en)); return x })} />
                  </div>
                  <span className="flex gap-1">
                    <button className="btn-outline px-2 min-h-9" aria-label="Up" onClick={() => moveEntry(k, j, -1)}><ArrowUpIcon width={16} /></button>
                    <button className="btn-outline px-2 min-h-9" aria-label="Down" onClick={() => moveEntry(k, j, 1)}><ArrowDownIcon width={16} /></button>
                    <button className="btn-outline px-2 min-h-9 text-primary" aria-label={t('admin.delete')} onClick={() => patch(k, (x) => { x.entries = x.entries.filter((_, q) => q !== j); return x })}><TrashIcon width={16} /></button>
                  </span>
                </li>
              ))}
            </ol>
            {r.entries.length < (r.max_items || 8) && options.length > 0 && (
              <label className="grid gap-1 text-sm max-w-xl">{t('rank.addProduct')}
                <select className="input" value="" onChange={(e) => { const p = products.find((x) => x.id === e.target.value); if (p) patch(k, (x) => { x.entries = [...x.entries, { product: p, note: {} }]; return x }) }}>
                  <option value="">{t('rank.pick')}</option>
                  {options.map((p) => <option key={p.id} value={p.id}>{[p.type === 'recipe' ? t('rank.recipeTag') : p.product?.brand, pick(p.title)].filter(Boolean).join(' · ')}</option>)}
                </select>
              </label>
            )}
            <p className="text-sm text-muted">{r.entries.length} / {r.max_items || 8}</p>
          </div>
        )
      })}

      <div className="flex flex-wrap gap-3 items-center">
        <button className="btn-outline" onClick={() => setList((a) => [...a, { id: null, title: {}, blurb: {}, category_id: cats[0]?.id ?? null, is_hidden: false, max_items: 8, entries: [] }])}><PlusIcon /> {t('rank.add')}</button>
        <button className="btn-primary" disabled={busy} onClick={save}>{t('admin.save')}</button>
        {msg && <span role="status" className="text-sm">{msg}</span>}
      </div>
    </div>
  )
}
