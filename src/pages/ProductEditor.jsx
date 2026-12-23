import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { getItem, listCategories, uploadImage, imgUrl, imgFromPaste, isCoupangBanner, BANNER_WARN, imageFromClipboard } from '../lib/api.js'
import { platformOf } from '../lib/ingredients.js'
import { TrashIcon, PlusIcon } from '../components/Icons.jsx'
import AiFill from '../components/AiFill.jsx'
import { productPrompt } from '../lib/prompts.js'

// 产品编辑（管理员）：名称 / 简介三语、品牌、价格、购买链接、图片、规格、分类、显示或隐藏、删除
const L3 = () => ({ zh: '', en: '', ko: '' })
const tri = (v) => ({ zh: v?.zh ?? '', en: v?.en ?? '', ko: v?.ko ?? '' })

export default function ProductEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const { t, pick } = useI18n()
  const { session, isAdmin, ready } = useAuth()
  const authLoading = !ready
  const fileRef = useRef(null)
  const [lang, setLang] = useState('zh')
  const [loaded, setLoaded] = useState(false)
  const [title, setTitle] = useState(L3())
  const [summary, setSummary] = useState(L3())
  const [brand, setBrand] = useState('')
  const [price, setPrice] = useState('')
  const [url, setUrl] = useState('')
  const [cover, setCover] = useState('')
  const [specs, setSpecs] = useState([]) // [{k, v}]
  const [cats, setCats] = useState([])
  const [allCats, setAllCats] = useState([])
  const [status, setStatus] = useState('published')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState(null)
  const [confirmDel, setConfirmDel] = useState(false)

  useEffect(() => { if (!authLoading && !session) nav('/login', { replace: true }) }, [authLoading, session, nav])
  useEffect(() => { listCategories('product').then(setAllCats).catch(() => {}) }, [])
  useEffect(() => {
    getItem(id).then((it) => {
      if (!it) { setMsg({ type: 'error', text: t('product.notFound') }); return }
      const p = it.product ?? {}
      setTitle(tri(it.title)); setSummary(tri(it.summary)); setCover(it.cover_url ?? '')
      setBrand(p.brand ?? ''); setPrice(p.price ?? ''); setUrl(p.affiliate_url ?? '')
      setSpecs(Object.entries(p.specs ?? {}).map(([k, v]) => ({ k, v: String(v ?? '') })))
      setCats(it.categories.map((c) => c.id)); setStatus(it.status ?? 'published')
      setLang(['zh', 'en', 'ko'].find((l) => it.title?.[l]) || 'zh')
      setLoaded(true)
    }).catch((e) => setMsg({ type: 'error', text: e.message }))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function onCover(file) {
    if (!file) return
    setBusy('img'); setMsg(null)
    try { const u = await uploadImage(file, session.user.id, 'products', { crop: 1 }); if (u) setCover(u) } catch (e) { setMsg({ type: 'error', text: e.message }) }
    setBusy('')
  }

  async function save() {
    if (!Object.values(title).some((x) => x.trim())) { setMsg({ type: 'error', text: t('editor.needTitle') }); return }
    setBusy('save'); setMsg(null)
    try {
      const { error: e1 } = await supabase.from('items').update({ title, summary, cover_url: cover || null, status }).eq('id', id)
      if (e1) throw e1
      const link = url.trim()
      const specObj = Object.fromEntries(specs.filter((s) => s.k.trim()).map((s) => [s.k.trim(), s.v.trim()]))
      const n = Number(String(price).replace(/[^\d.]/g, ''))
      const { error: e2 } = await supabase.from('product_details').upsert({
        item_id: id, brand: brand.trim() || null, price: Number.isFinite(n) && String(price).trim() !== '' ? n : null,
        affiliate_url: link || null, platform: link ? platformOf(link) || 'other' : null, specs: specObj,
      })
      if (e2) throw e2
      await supabase.from('item_categories').delete().eq('item_id', id)
      if (cats.length) {
        const { error: e3 } = await supabase.from('item_categories').insert(cats.map((c) => ({ item_id: id, category_id: c })))
        if (e3) throw e3
      }
      nav(`/products/${id}`)
    } catch (e) { setMsg({ type: 'error', text: e.message }); setBusy('') }
  }

  async function remove() {
    if (!confirmDel) { setConfirmDel(true); return }
    setBusy('save')
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) { setMsg({ type: 'error', text: error.message }); setBusy(''); return }
    nav('/products')
  }

  if (!authLoading && session && !isAdmin) return <main className="max-w-3xl mx-auto px-4 py-16"><p className="card p-6">{t('editor.noPermission')}</p></main>
  if (!loaded) return <main className="max-w-3xl mx-auto px-4 py-16 text-muted">{msg?.text || t('common.loading')}</main>

  const linkPf = platformOf(url.trim())
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-14 pb-32">
      <Link to={`/products/${id}`} className="text-muted">← {t('editor.back')}</Link>
      <h1 className="font-serif text-[40px] sm:text-[52px] leading-tight mt-4">{t('pe.title')}</h1>

      <div className="mt-6">
        <AiFill
          prompt={() => productPrompt({ name: title.ko || title.zh || title.en, url })}
          hint='粘贴 AI 的回复，例如 {"title": {…}, "brand": "…", …}'
          done="已填入 ✓ 检查下面的内容，再点「保存」"
          onFill={(j) => {
            const t3 = (o) => (o && typeof o === 'object' ? Object.fromEntries(['zh', 'en', 'ko'].filter((l) => typeof o[l] === 'string' && o[l].trim()).map((l) => [l, o[l].trim()])) : {})
            setTitle((x) => ({ ...x, ...t3(j.title) }))
            setSummary((x) => ({ ...x, ...t3(j.summary) }))
            if (typeof j.brand === 'string' && j.brand.trim()) setBrand(j.brand.trim())
            if (j.price != null && j.price !== '' && Number.isFinite(Number(String(j.price).replace(/[^\d.]/g, '')))) setPrice(String(j.price).replace(/[^\d.]/g, ''))
            if (typeof j.image === 'string' && /^https?:/.test(j.image.trim()) && !isCoupangBanner(j.image)) setCover(j.image.trim())
            if (typeof j.package === 'string' && j.package.trim()) setSpecs((s) => (s.some((x) => x.k === 'package') ? s.map((x) => (x.k === 'package' ? { ...x, v: j.package.trim() } : x)) : [...s, { k: 'package', v: j.package.trim() }]))
          }} />
        <p className="mt-2 text-[13px] text-muted">提示词会带上现在的产品名和购买链接；先填好链接再复制，AI 能读到商品页。</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">{t('editor.writingIn')}</span>
        {LANGS.map((l) => (
          <button key={l.code} type="button" onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
            className={`min-h-10 px-4 rounded-full border text-sm ${lang === l.code ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{l.label}</button>
        ))}
      </div>

      <section className="card p-5 sm:p-7 mt-6 grid gap-5">
        <label className="grid gap-2">
          <span className="text-sm font-medium">{t('pe.name')} · {LANGS.find((l) => l.code === lang)?.label}</span>
          <input className="input text-lg" value={title[lang]} onChange={(e) => setTitle({ ...title, [lang]: e.target.value })} />
        </label>
        <label className="grid gap-2">
          <span className="text-sm font-medium">{t('pe.summary')} · {LANGS.find((l) => l.code === lang)?.label}</span>
          <textarea className="input min-h-28" value={summary[lang]} placeholder={t('pe.summaryPh')} onChange={(e) => setSummary({ ...summary, [lang]: e.target.value })} />
        </label>

        <div className="grid gap-2">
          <span className="text-sm font-medium">{t('pe.image')}</span>
          <div className="flex items-center gap-4">
            <div className="w-28 h-28 rounded-lg border border-line bg-white overflow-hidden grid place-items-center text-muted text-xs">
              {cover ? <img src={imgUrl(cover)} alt="" className="w-full h-full object-contain" /> : '—'}
            </div>
            <div className="grid gap-2">
              <button type="button" className="btn-outline min-h-11 text-sm" disabled={!!busy} onClick={() => fileRef.current?.click()}>
                {busy === 'img' ? t('common.loading') : cover ? t('editor.changeImage') : t('editor.uploadImage')}
              </button>
              {cover && <button type="button" className="text-sm text-muted underline" onClick={() => setCover('')}>{t('editor.removeImage')}</button>}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onCover(e.target.files?.[0]); e.target.value = '' }} />
            </div>
          </div>
          <input className="input text-sm" value={cover.startsWith('http') ? cover : ''} placeholder="截图后点这里 Ctrl+V 直接上传，或贴图片网址" onPaste={(e) => { const f = imageFromClipboard(e); if (f) { e.preventDefault(); onCover(f) } }} onChange={(e) => setCover(imgFromPaste(e.target.value))} />
          {isCoupangBanner(cover) && <p className="text-[14px] text-[#8E3F22]">{BANNER_WARN}</p>}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="grid gap-2">
            <span className="text-sm font-medium">{t('imp.brand')}</span>
            <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium">{t('imp.price')}</span>
            <input className="input" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
        </div>

        <label className="grid gap-2">
          <span className="text-sm font-medium">{t('imp.link')}</span>
          <input className="input" type="url" value={url} placeholder="https://link.coupang.com/a/…" onChange={(e) => setUrl(e.target.value)} />
          <span className={`text-[13px] ${url.trim() && !/link\.coupang\.com\/a\//.test(url) && linkPf === 'coupang' ? 'text-primary' : 'text-muted'}`}>
            {url.trim() && !/link\.coupang\.com\/a\//.test(url) && linkPf === 'coupang' ? t('pe.notPartners') : t('pe.linkHint')}
          </span>
        </label>
      </section>

      <section className="card p-5 sm:p-7 mt-6 grid gap-3">
        <span className="text-sm font-medium">{t('product.specs')}</span>
        {specs.map((s, k) => (
          <div key={k} className="flex gap-2">
            <input className="input w-36 shrink-0" value={s.k} placeholder={t('pe.specKey')} onChange={(e) => setSpecs(specs.map((x, j) => (j === k ? { ...x, k: e.target.value } : x)))} />
            <input className="input" value={s.v} placeholder={t('pe.specVal')} onChange={(e) => setSpecs(specs.map((x, j) => (j === k ? { ...x, v: e.target.value } : x)))} />
            <button type="button" className="p-2 text-muted hover:text-primary" aria-label={t('editor.delete')} onClick={() => setSpecs(specs.filter((_, j) => j !== k))}><TrashIcon /></button>
          </div>
        ))}
        <button type="button" className="btn-outline min-h-11 text-sm justify-self-start" onClick={() => setSpecs([...specs, { k: '', v: '' }])}><PlusIcon />{t('pe.addSpec')}</button>
      </section>

      {allCats.length > 0 && (
        <section className="card p-5 sm:p-7 mt-6 grid gap-2">
          <span className="text-sm font-medium">{t('editor.categories')}</span>
          <div className="flex flex-wrap gap-2">
            {allCats.map((c) => {
              const on = cats.includes(c.id)
              return (
                <button key={c.id} type="button" onClick={() => setCats(on ? cats.filter((x) => x !== c.id) : [...cats, c.id])}
                  className={`min-h-9 px-3 rounded-full border text-sm ${on ? 'bg-primary text-white border-primary' : 'border-line bg-card'}`}>{pick(c.name)}</button>
              )
            })}
          </div>
        </section>
      )}

      <section className="card p-5 sm:p-7 mt-6 flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium">{t('pe.visibility')}</span>
        {['published', 'draft'].map((s) => (
          <button key={s} type="button" onClick={() => setStatus(s)} aria-pressed={status === s}
            className={`min-h-10 px-4 rounded-full border text-sm ${status === s ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{s === 'published' ? t('ra.show') : t('ra.hide')}</button>
        ))}
      </section>

      {msg && <p className={`mt-4 text-sm ${msg.type === 'error' ? 'text-primary' : 'text-muted'}`}>{msg.text}</p>}

      <div className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-line shadow-[0_-8px_24px_rgba(32,25,20,.08)] pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-3 flex items-center gap-3">
          <button type="button" className={`min-h-11 px-4 rounded-lg text-sm ${confirmDel ? 'bg-red-600 text-white' : 'border border-line bg-card'}`}
            disabled={!!busy} onClick={remove} onBlur={() => setConfirmDel(false)}>{confirmDel ? t('pe.confirmDelete') : t('pe.delete')}</button>
          <button type="button" className="btn-primary min-h-12 sm:min-h-11 px-8 ml-auto flex-1 sm:flex-none text-base font-semibold" disabled={!!busy} onClick={save}>{busy === 'save' ? t('common.loading') : t('pm.save')}</button>
        </div>
      </div>
    </main>
  )
}
