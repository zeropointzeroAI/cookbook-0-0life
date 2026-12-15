import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useI18n } from '../lib/i18n.jsx'
import { listCategories } from '../lib/api.js'
import { parseProducts, langOf, isPlainCoupang, toNumber } from '../lib/importParse.js'
import { platformOf } from '../lib/ingredients.js'
import { parsePackage } from '../lib/cost.js'

const autoPack = (name) => { const x = parsePackage(name); return x ? (x.kind === 'mass' ? `${x.value}g` : `${x.value}×`) : '' }
import { TrashIcon } from './Icons.jsx'
import ImagePicker from './ImagePicker.jsx'

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase()

// 批量导入商品：粘贴 → 预览（可改）→ 导入
export default function ProductImporter({ onDone }) {
  const { t, pick } = useI18n()
  const [text, setText] = useState('')
  const [rows, setRows] = useState([])
  const [cats, setCats] = useState([])
  const [ings, setIngs] = useState([])
  const [existing, setExisting] = useState({ names: new Set(), urls: new Set() })
  const [defaultCat, setDefaultCat] = useState('')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    listCategories('product').then(setCats).catch(() => {})
    supabase.from('ingredients').select('id, name_key, name').is('merged_into', null).order('name_key').then(({ data }) => setIngs(data ?? []))
  }, [])

  // 已有商品：名字或链接一样的，默认不勾选
  async function loadExisting() {
    const { data } = await supabase.from('items').select('title, product_details(affiliate_url)').eq('type', 'product')
    const names = new Set(), urls = new Set()
    for (const it of data ?? []) {
      Object.values(it.title ?? {}).forEach((v) => v && names.add(norm(v)))
      const d = Array.isArray(it.product_details) ? it.product_details[0] : it.product_details
      if (d?.affiliate_url) urls.add(d.affiliate_url)
    }
    const ex = { names, urls }
    setExisting(ex)
    return ex
  }

  const ingLabel = (i) => `${pick(i.name) || i.name_key}${i.name?.en && pick(i.name) !== i.name.en ? ` (${i.name.en})` : ''}`
  const ingByLabel = useMemo(() => new Map(ings.map((i) => [norm(ingLabel(i)), i.id]).concat(ings.map((i) => [norm(i.name_key), i.id]))), [ings]) // eslint-disable-line react-hooks/exhaustive-deps

  async function preview() {
    setMsg(null)
    const ex = await loadExisting()
    const parsed = parseProducts(text)
    if (!parsed.length) { setMsg({ type: 'error', text: t('imp.nothingFound') }); return }
    setRows(parsed.map((r) => {
      const dup = ex.names.has(norm(r.name)) || (r.url && ex.urls.has(r.url))
      return { k: crypto.randomUUID(), on: !dup, dup, name: r.name, brand: '', price: r.price ?? '', url: r.url, image: r.image, cat: '', ing: '', pack: '' }
    }))
  }

  const set = (k, patch) => setRows((xs) => xs.map((x) => (x.k === k ? { ...x, ...patch } : x)))
  const chosen = rows.filter((r) => r.on)
  const plain = chosen.filter((r) => isPlainCoupang(r.url))

  // 普通 Coupang 链接 → Partners 链接（需要在 Supabase 里配置好 Partners API 钥匙）
  async function toPartners() {
    setBusy('link'); setMsg(null)
    try {
      const { data, error } = await supabase.functions.invoke('coupang-deeplink', { body: { urls: plain.map((r) => r.url) } })
      if (error || !data?.links) throw error || new Error('bad response')
      let n = 0
      setRows((xs) => xs.map((x) => { const v = data.links[x.url]; if (v) { n++; return { ...x, url: v } } return x }))
      setMsg({ type: 'ok', text: t('imp.linksDone').replace('{n}', String(Object.keys(data.links).length || n)) })
    } catch {
      setMsg({ type: 'error', text: t('imp.linksUnavailable') })
    }
    setBusy('')
  }

  async function runImport() {
    if (!chosen.length) return
    setBusy('import'); setMsg(null)
    let ok = 0
    const failed = []
    for (const r of chosen) {
      try {
        const name = r.name.trim()
        const { data: item, error } = await supabase.from('items').insert({
          type: 'product', status: 'published', source_lang: langOf(name),
          title: { [langOf(name)]: name }, cover_url: r.image.trim() || null,
        }).select('id').single()
        if (error) throw error
        const url = r.url.trim()
        const { error: dErr } = await supabase.from('product_details').insert({
          item_id: item.id, price: toNumber(r.price), currency: 'KRW', brand: r.brand.trim() || null,
          affiliate_url: url || null, platform: url ? platformOf(url) : null,
          specs: r.pack.trim() ? { package: r.pack.trim() } : {},
        })
        if (dErr) throw dErr
        const cat = r.cat || defaultCat
        if (cat) await supabase.from('item_categories').insert({ item_id: item.id, category_id: cat })
        const ingId = ingByLabel.get(norm(r.ing))
        if (ingId) {
          const { count } = await supabase.from('ingredient_products').select('*', { count: 'exact', head: true }).eq('ingredient_id', ingId)
          await supabase.from('ingredient_products').insert({ ingredient_id: ingId, product_id: item.id, position: count ?? 0 })
        }
        ok++
        setRows((xs) => xs.filter((x) => x.k !== r.k))
      } catch (e) {
        failed.push(`${r.name}: ${e.message}`)
      }
    }
    setBusy('')
    setMsg({ type: failed.length ? 'error' : 'ok', text: t('imp.done').replace('{n}', String(ok)) + (failed.length ? ` ${t('imp.failed')} ${failed.join('；')}` : '') })
    if (ok) { setText(''); onDone?.() }
  }

  return (
    <div className="card p-5 sm:p-6 mt-4 grid gap-4">
      <div>
        <p className="text-[15px] leading-relaxed">{t('imp.howto')}</p>
        <ul className="mt-2 text-[13px] text-muted list-disc pl-5 grid gap-0.5">
          <li>{t('imp.fmtOrder')}</li>
          <li>{t('imp.fmtTable')}</li>
          <li><code className="font-mono">{t('imp.fmtPipe')}</code></li>
        </ul>
      </div>
      <textarea className="input min-h-40 font-mono text-[13px]" value={text} onChange={(e) => setText(e.target.value)}
        placeholder={'곰곰 모짜렐라 치즈 슈레드, 1kg | 11,900 | https://link.coupang.com/a/...'} />
      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" className="btn-primary min-h-10" disabled={!text.trim() || !!busy} onClick={preview}>{t('imp.preview')}</button>
        {rows.length > 0 && <button type="button" className="btn-outline min-h-10" onClick={() => setRows([])}>{t('imp.clear')}</button>}
      </div>

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <label className="text-sm flex items-center gap-2">{t('imp.defaultCat')}
              <select className="input !min-h-9 !py-1 !w-auto text-sm" value={defaultCat} onChange={(e) => setDefaultCat(e.target.value)}>
                <option value="">—</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{pick(c.name)}</option>)}
              </select>
            </label>
            {plain.length > 0 && (
              <button type="button" className="btn-outline min-h-9 text-sm" disabled={!!busy} onClick={toPartners}>
                {busy === 'link' ? t('common.loading') : t('imp.toPartners').replace('{n}', String(plain.length))}
              </button>
            )}
          </div>

          <ul className="grid gap-3">
            {rows.map((r) => (
              <li key={r.k} className={`rounded-lg border p-3 grid gap-2 ${r.on ? 'border-line bg-card' : 'border-dashed border-line bg-bg opacity-70'}`}>
                <div className="flex items-start gap-2">
                  <input type="checkbox" className="mt-3 w-4 h-4 accent-[#CA4B20]" checked={r.on} onChange={(e) => set(r.k, { on: e.target.checked })} aria-label={t('imp.include')} />
                  <input className="input flex-1" value={r.name} onChange={(e) => set(r.k, { name: e.target.value })} aria-label={t('imp.name')} />
                  <button type="button" className="w-10 h-10 grid place-items-center text-muted hover:text-primary" aria-label="Delete" onClick={() => setRows(rows.filter((x) => x.k !== r.k))}><TrashIcon width={16} /></button>
                </div>
                {r.dup && <p className="text-[13px] text-primary pl-6">{t('imp.dup')}</p>}
                <div className="grid grid-cols-2 sm:grid-cols-[7rem_8rem_8rem_minmax(0,1fr)] gap-2 pl-6 [&>select]:sm:col-start-1">
                  <input className="input text-sm" inputMode="numeric" value={r.price} onChange={(e) => set(r.k, { price: e.target.value })} placeholder={t('imp.price')} aria-label={t('imp.price')} />
                  <input className="input text-sm" value={r.brand} onChange={(e) => set(r.k, { brand: e.target.value })} placeholder={t('imp.brand')} aria-label={t('imp.brand')} />
                  <input className="input text-sm" value={r.pack} onChange={(e) => set(r.k, { pack: e.target.value })} placeholder={autoPack(r.name) || t('pm.package')} title={t('pm.package')} aria-label={t('pm.package')} />
                  <input className={`input text-sm col-span-2 sm:col-span-1 ${!r.url && r.on ? '!border-primary/50' : ''}`} type="url" value={r.url} onChange={(e) => set(r.k, { url: e.target.value })} placeholder={t('imp.link')} aria-label={t('imp.link')} />
                  <div className="col-span-2 sm:col-span-4"><ImagePicker value={r.image} onChange={(v) => set(r.k, { image: v })} /></div>
                  <select className="input text-sm sm:col-span-1" value={r.cat} onChange={(e) => set(r.k, { cat: e.target.value })} aria-label={t('imp.cat')}>
                    <option value="">{t('imp.useDefault')}</option>
                    {cats.map((c) => <option key={c.id} value={c.id}>{pick(c.name)}</option>)}
                  </select>
                  <input className="input text-sm sm:col-span-3" list="imp-ings" value={r.ing} onChange={(e) => set(r.k, { ing: e.target.value })} placeholder={t('imp.ing')} aria-label={t('imp.ing')} />
                </div>
              </li>
            ))}
          </ul>
          <datalist id="imp-ings">{ings.map((i) => <option key={i.id} value={ingLabel(i)} />)}</datalist>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary min-h-11" disabled={!chosen.length || !!busy} onClick={runImport}>
              {busy === 'import' ? t('common.loading') : t('imp.import').replace('{n}', String(chosen.length))}
            </button>
            {chosen.some((r) => !r.url.trim()) && <span className="text-[13px] text-muted">{t('imp.noLinkNote')}</span>}
          </div>
        </>
      )}
      {msg && <p role="status" className={`text-sm ${msg.type === 'error' ? 'text-primary' : 'text-muted'}`}>{msg.text}</p>}
    </div>
  )
}
