import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { listHeroSlides, uploadImage, imgUrl } from '../lib/api.js'
import { ArrowUpIcon, ArrowDownIcon, TrashIcon, PlusIcon } from './Icons.jsx'

const blank = () => ({ id: null, image_url: '', eyebrow: {}, title: {}, subtitle: {}, primary_cta: { label: {}, href: '' }, secondary_cta: { label: {}, href: '' }, is_active: true })

// 管理后台：首页轮播 KV 编辑（三语、图片上传、排序、显示开关）
export default function HeroEditor() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [slides, setSlides] = useState(null)
  const [edit, setEdit] = useState('zh')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => setSlides((await listHeroSlides({ all: true })).map((s) => ({ ...blank(), ...s, primary_cta: s.primary_cta ?? { label: {}, href: '' }, secondary_cta: s.secondary_cta ?? { label: {}, href: '' } })))
  useEffect(() => { load().catch((e) => setMsg(e.message)) }, [])

  const patch = (k, fn) => setSlides((all) => all.map((s, i) => (i === k ? fn(structuredClone(s)) : s)))
  const field = (k, key) => ({
    value: slides[k][key]?.[edit] ?? '',
    onChange: (e) => patch(k, (s) => { s[key] = { ...(s[key] || {}), [edit]: e.target.value }; return s }),
  })
  const ctaField = (k, which, part) => part === 'href'
    ? { value: slides[k][which]?.href ?? '', onChange: (e) => patch(k, (s) => { s[which] = { ...(s[which] || { label: {} }), href: e.target.value }; return s }) }
    : { value: slides[k][which]?.label?.[edit] ?? '', onChange: (e) => patch(k, (s) => { s[which] = { href: s[which]?.href ?? '', label: { ...(s[which]?.label || {}), [edit]: e.target.value } }; return s }) }

  const saveAll = async () => {
    setBusy(true); setMsg('')
    try {
      for (const [i, s] of slides.entries()) {
        const row = {
          image_url: s.image_url || 'img/hero-quesadilla.jpg', eyebrow: s.eyebrow, title: s.title, subtitle: s.subtitle,
          primary_cta: s.primary_cta?.href || Object.values(s.primary_cta?.label || {}).some(Boolean) ? s.primary_cta : null,
          secondary_cta: s.secondary_cta?.href || Object.values(s.secondary_cta?.label || {}).some(Boolean) ? s.secondary_cta : null,
          is_active: s.is_active, sort_order: i,
        }
        const { error } = s.id ? await supabase.from('hero_slides').update(row).eq('id', s.id) : await supabase.from('hero_slides').insert(row)
        if (error) throw error
      }
      await load(); setMsg(t('admin.saved'))
    } catch (e) { setMsg(t('common.error') + e.message) }
    setBusy(false)
  }

  const remove = async (k) => {
    const s = slides[k]
    if (s.id) { const { error } = await supabase.from('hero_slides').delete().eq('id', s.id); if (error) { setMsg(t('common.error') + error.message); return } }
    setSlides((all) => all.filter((_, i) => i !== k))
  }
  const move = (k, d) => setSlides((all) => { const a = [...all]; const j = k + d; if (j < 0 || j >= a.length) return a; [a[k], a[j]] = [a[j], a[k]]; return a })
  const upload = async (k, file) => {
    if (!file) return
    setBusy(true)
    try { const url = await uploadImage(file, user.id, 'hero'); patch(k, (s) => { s.image_url = url; return s }) } catch (e) { setMsg(t('common.error') + e.message) }
    setBusy(false)
  }

  if (!slides) return <p className="text-muted mt-4">{t('common.loading')}</p>
  const input = 'input'
  return (
    <div className="mt-4 grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">{t('admin.editLang')}</span>
        {LANGS.map((l) => (
          <button key={l.code} aria-pressed={edit === l.code} onClick={() => setEdit(l.code)}
            className={`min-h-10 px-4 rounded-full border text-sm ${edit === l.code ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{l.label}</button>
        ))}
      </div>
      {slides.map((s, k) => (
        <div key={s.id ?? `new-${k}`} className="card p-5 grid gap-4 md:grid-cols-[260px_minmax(0,1fr)]">
          <div className="grid gap-3 content-start">
            <div className="aspect-[16/10] rounded-lg overflow-hidden bg-ink">{s.image_url && <img src={imgUrl(s.image_url)} alt="" className="w-full h-full object-cover" />}</div>
            <label className="btn-outline cursor-pointer text-sm">
              {t('admin.uploadImage')}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(k, e.target.files?.[0])} />
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.is_active} onChange={(e) => patch(k, (x) => { x.is_active = e.target.checked; return x })} className="w-5 h-5 accent-[var(--color-primary)]" /> {t('admin.showSlide')}</label>
            <div className="flex gap-2">
              <button className="btn-outline px-3" aria-label="Up" onClick={() => move(k, -1)}><ArrowUpIcon /></button>
              <button className="btn-outline px-3" aria-label="Down" onClick={() => move(k, 1)}><ArrowDownIcon /></button>
              <button className="btn-outline px-3 text-primary" aria-label={t('admin.delete')} onClick={() => remove(k)}><TrashIcon /></button>
            </div>
          </div>
          <div className="grid gap-3 min-w-0">
            <label className="grid gap-1 text-sm">{t('admin.eyebrow')}<input className={input} {...field(k, 'eyebrow')} /></label>
            <label className="grid gap-1 text-sm">{t('admin.heroTitle')}<input className={input} {...field(k, 'title')} /></label>
            <label className="grid gap-1 text-sm">{t('admin.heroSubtitle')}<textarea rows={2} className={`${input} py-2`} {...field(k, 'subtitle')} /></label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">{t('admin.cta1')}<input className={input} {...ctaField(k, 'primary_cta', 'label')} /></label>
              <label className="grid gap-1 text-sm">{t('admin.link')}<input className={input} placeholder="/recipes" {...ctaField(k, 'primary_cta', 'href')} /></label>
              <label className="grid gap-1 text-sm">{t('admin.cta2')}<input className={input} {...ctaField(k, 'secondary_cta', 'label')} /></label>
              <label className="grid gap-1 text-sm">{t('admin.link')}<input className={input} placeholder="/products" {...ctaField(k, 'secondary_cta', 'href')} /></label>
            </div>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-3 items-center">
        <button className="btn-outline" onClick={() => setSlides((a) => [...a, blank()])}><PlusIcon /> {t('admin.addSlide')}</button>
        <button className="btn-primary" disabled={busy} onClick={saveAll}>{t('admin.save')}</button>
        {msg && <span role="status" className="text-sm">{msg}</span>}
      </div>
    </div>
  )
}
