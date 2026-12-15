import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { platformOf } from '../lib/ingredients.js'
import { toNumber } from '../lib/importParse.js'
import { parsePackage } from '../lib/cost.js'

// 从商品名自动读出的包装量，显示成灰色提示
const autoPack = (p) => { const x = parsePackage(Object.values(p.title ?? {}).join(' ')); return x ? (x.kind === 'mass' ? `${x.value}g` : `${x.value}×`) : '' }
import { TrashIcon } from './Icons.jsx'
import ImagePicker from './ImagePicker.jsx'

const one = (x) => (Array.isArray(x) ? x[0] : x)

// 商品列表：搜索、改价格/链接/图片、隐藏、删除
export default function ProductManager({ reloadKey }) {
  const { t, pick } = useI18n()
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  const [edits, setEdits] = useState({})
  const [busy, setBusy] = useState(null)
  const [msg, setMsg] = useState(null)

  async function load() {
    const { data, error } = await supabase.from('items')
      .select('id, title, status, cover_url, created_at, product_details(price, affiliate_url, brand, specs)')
      .eq('type', 'product').order('created_at', { ascending: false })
    if (error) { setMsg(error.message); return }
    setList(data.map((x) => ({ ...x, d: one(x.product_details) ?? {} })))
  }
  useEffect(() => { load() }, [reloadKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const val = (p, f) => edits[p.id]?.[f] ?? (f === 'cover_url' ? p.cover_url ?? '' : f === 'package' ? p.d.specs?.package ?? '' : p.d[f] ?? '')
  const edit = (id, f, v) => setEdits((e) => ({ ...e, [id]: { ...e[id], [f]: v } }))

  async function save(p) {
    setBusy(p.id); setMsg(null)
    const e = edits[p.id] ?? {}
    const url = (e.affiliate_url ?? p.d.affiliate_url ?? '').trim()
    const { error } = await supabase.from('product_details').upsert({
      item_id: p.id, price: toNumber(e.price ?? p.d.price), affiliate_url: url || null, platform: url ? platformOf(url) : null,
      specs: { ...(p.d.specs ?? {}), package: (e.package ?? p.d.specs?.package ?? '').trim() || undefined },
    })
    let err = error
    if (!err && e.cover_url !== undefined) err = (await supabase.from('items').update({ cover_url: e.cover_url.trim() || null }).eq('id', p.id)).error
    if (err) setMsg(err.message)
    else { setEdits((x) => { const n = { ...x }; delete n[p.id]; return n }); await load() }
    setBusy(null)
  }

  async function toggle(p) {
    setBusy(p.id)
    const { error } = await supabase.from('items').update({ status: p.status === 'published' ? 'draft' : 'published' }).eq('id', p.id)
    if (error) setMsg(error.message); else await load()
    setBusy(null)
  }

  async function remove(p) {
    if (!window.confirm(t('pm.confirmDelete').replace('{name}', pick(p.title)))) return
    setBusy(p.id)
    const { error } = await supabase.from('items').delete().eq('id', p.id)
    if (error) setMsg(error.message); else await load()
    setBusy(null)
  }

  if (!list) return <p className="mt-4 text-muted">{msg ?? t('common.loading')}</p>
  const shown = list.filter((p) => !q.trim() || Object.values(p.title ?? {}).join(' ').toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="mt-4 grid gap-3">
      <div className="flex flex-wrap gap-3 items-center">
        <input className="input max-w-xs" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('pm.search')} />
        <span className="text-sm text-muted">{t('pm.count').replace('{n}', String(list.length)).replace('{h}', String(list.filter((p) => p.status !== 'published').length))}</span>
      </div>
      {msg && <p className="text-sm text-primary">{msg}</p>}
      <ul className="grid gap-2">
        {shown.map((p) => {
          const dirty = !!edits[p.id]
          const hidden = p.status !== 'published'
          return (
            <li key={p.id} className={`card p-3 grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 ${hidden ? 'opacity-60' : ''}`}>
              {p.cover_url
                ? <img src={imgUrl(p.cover_url)} alt="" className="w-14 h-14 rounded-md object-cover bg-bg border border-line" />
                : <span className="w-14 h-14 rounded-md bg-bg border border-dashed border-line" />}
              <div className="min-w-0 grid gap-2">
                <div className="flex items-start gap-2">
                  <Link to={`/products/${p.id}`} className="flex-1 min-w-0 font-medium leading-snug hover:text-primary line-clamp-2">{pick(p.title)}</Link>
                  {hidden && <span className="shrink-0 text-[12px] px-2 py-0.5 rounded-full bg-line text-muted">{t('pm.hidden')}</span>}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-[7rem_9rem_minmax(0,1fr)_minmax(0,1fr)] gap-2">
                  <input className="input text-sm" inputMode="numeric" value={val(p, 'price')} onChange={(e) => edit(p.id, 'price', e.target.value)} placeholder={t('imp.price')} aria-label={t('imp.price')} />
                  <input className="input text-sm" value={val(p, 'package')} onChange={(e) => edit(p.id, 'package', e.target.value)} placeholder={autoPack(p) || t('pm.package')} title={t('pm.package')} aria-label={t('pm.package')} />
                  <input className="input text-sm col-span-2 sm:col-span-1" type="url" value={val(p, 'affiliate_url')} onChange={(e) => edit(p.id, 'affiliate_url', e.target.value)} placeholder={t('imp.link')} aria-label={t('imp.link')} />
                  <div className="col-span-2 sm:col-span-1"><ImagePicker value={val(p, 'cover_url')} onChange={(v) => edit(p.id, 'cover_url', v)} /></div>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  {dirty && <button type="button" className="btn-primary min-h-9 text-sm" disabled={busy === p.id} onClick={() => save(p)}>{t('pm.save')}</button>}
                  <button type="button" className="btn-outline min-h-9 text-sm" disabled={busy === p.id} onClick={() => toggle(p)}>{hidden ? t('pm.show') : t('pm.hide')}</button>
                  <button type="button" className="min-h-9 px-2 text-sm text-muted hover:text-primary inline-flex items-center gap-1 ml-auto" disabled={busy === p.id} onClick={() => remove(p)}><TrashIcon width={15} /> {t('pm.delete')}</button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
