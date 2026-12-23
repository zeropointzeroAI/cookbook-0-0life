import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { getProfile, updateMyProfile } from '../lib/api.js'
import { COUNTRIES, countryName } from '../lib/countries.js'
import AvatarEditor from '../components/AvatarEditor.jsx'
import Avatar from '../components/Avatar.jsx'
import Flag from '../components/Flag.jsx'
import { ALLERGENS, useAllergy } from '../lib/allergy.js'
import { AI_SITES, extractJson, allergyScanPrompt } from '../lib/prompts.js'

// 设置：头像（像素）、昵称、@用户名、国家（国旗）、一句话介绍；以后的「过敏食物替换」也放这里
export default function Settings() {
  const { t, lang } = useI18n()
  const { user, ready } = useAuth()
  const nav = useNavigate()
  const [qs] = useSearchParams()
  const [p, setP] = useState(null)
  const [form, setForm] = useState({ display_name: '', handle: '', country: '', bio: '' })
  const [editAvatar, setEditAvatar] = useState(qs.get('avatar') === '1')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => { if (ready && !user) nav('/login', { replace: true }) }, [ready, user, nav])
  useEffect(() => {
    if (!user) return
    getProfile(user.id).then((x) => { setP(x); setForm({ display_name: x?.display_name || '', handle: x?.handle || '', country: x?.country || '', bio: x?.bio || '' }) })
  }, [user])
  if (!user || !p) return <main className="max-w-3xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>

  const hasSocial = 'handle' in p && 'country' in p
  const handleOk = !form.handle || /^[a-z0-9._]{3,24}$/.test(form.handle)

  async function saveAvatar(spec) {
    setBusy(true); setMsg(null)
    try { await updateMyProfile(user.id, { avatar_url: spec }); setP({ ...p, avatar_url: spec }); setEditAvatar(false); window.dispatchEvent(new Event('profile-updated')); setMsg({ ok: true, text: t('set.saved') }) }
    catch (e) { setMsg({ ok: false, text: e.message }) }
    setBusy(false)
  }
  async function save() {
    if (!handleOk) return
    setBusy(true); setMsg(null)
    const patch = { display_name: form.display_name.trim() || null, bio: form.bio.trim() || null }
    if (hasSocial) { patch.handle = form.handle.trim() || null; patch.country = form.country || null }
    try {
      await updateMyProfile(user.id, patch)
      window.dispatchEvent(new Event('profile-updated'))
      setMsg({ ok: true, text: hasSocial ? t('set.saved') : `${t('set.saved')} · ${t('set.needMigration')}` })
    } catch (e) {
      setMsg({ ok: false, text: /duplicate|unique/i.test(e.message) ? t('set.handleTaken') : e.message })
    }
    setBusy(false)
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-14 grid gap-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-[44px] sm:text-[56px] leading-none">{t('set.title')}</h1>
        <Link to={`/u/${p.handle || p.id}`} className="btn-outline min-h-11">{t('pf.me')} →</Link>
      </div>

      <section className="grid gap-4">
        <h2 className="font-serif text-3xl">{t('av.title')}</h2>
        {editAvatar
          ? <AvatarEditor value={p.avatar_url} userId={user.id} busy={busy} onSave={saveAvatar} onCancel={() => setEditAvatar(false)} />
          : (
            <div className="card p-5 flex items-center gap-5">
              <Avatar user={p} size={88} />
              <button type="button" className="btn-outline min-h-11" onClick={() => setEditAvatar(true)}>{t('pf.editAvatar')}</button>
            </div>
          )}
      </section>

      <section className="grid gap-4">
        <h2 className="font-serif text-3xl">{t('set.profile')}</h2>
        <div className="card p-5 sm:p-7 grid gap-5">
          <label className="grid gap-1.5"><span className="text-sm font-medium">{t('set.name')}</span>
            <input className="input" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={40} /></label>
          <label className="grid gap-1.5"><span className="text-sm font-medium">{t('set.handle')}</span>
            <div className="flex items-center gap-2"><span className="text-muted text-lg">@</span>
              <input className="input" value={form.handle} disabled={!hasSocial} onChange={(e) => setForm({ ...form, handle: e.target.value.toLowerCase().replace(/\s/g, '') })} placeholder="0.0zeropointlife" /></div>
            <span className={`text-[13px] ${handleOk ? 'text-muted' : 'text-primary'}`}>{hasSocial ? t('set.handleHint') : t('set.needMigration')}</span></label>
          <label className="grid gap-1.5"><span className="text-sm font-medium">{t('set.country')}</span>
            <div className="flex items-center gap-3">
              <select className="input" value={form.country} disabled={!hasSocial} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                <option value="">{t('set.none')}</option>
                {COUNTRIES.map(([code]) => <option key={code} value={code}>{countryName(code, lang)}</option>)}
              </select>
              {form.country && <Flag code={form.country} className="!w-9 !h-[27px]" />}
            </div></label>
          <label className="grid gap-1.5"><span className="text-sm font-medium">{t('set.bio')}</span>
            <input className="input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={80} /></label>
          <div className="flex items-center gap-3">
            <button type="button" className="btn-primary min-h-11 px-6" disabled={busy || !handleOk} onClick={save}>{t('set.save')}</button>
            {msg && <span className={`text-[14px] ${msg.ok ? 'text-[#3F5A2E]' : 'text-primary'}`}>{msg.text}</span>}
          </div>
        </div>
      </section>

      <AllergySection />
    </main>
  )
}

// 过敏食物：点选即保存；只有本人能看到（存在 user_prefs）
function AllergySection() {
  const { t, lang } = useI18n()
  const a = useAllergy()
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState(false)
  const save = async (patch) => {
    setErr(''); setSaved(false)
    try { await a.save(patch); setSaved(true) } catch (e) { setErr(e.message) }
  }
  const toggle = (c) => save({ allergies: a.allergies.includes(c) ? a.allergies.filter((x) => x !== c) : [...a.allergies, c] })
  useEffect(() => { if (location.hash.includes('allergy')) document.getElementById('allergy')?.scrollIntoView({ block: 'start' }) }, [])
  return (
    <section id="allergy" className="grid gap-4 scroll-mt-28">
      <h2 className="font-serif text-3xl">{t('set.allergy')}</h2>
      <div className="card p-5 sm:p-7 grid gap-5">
        <p className="text-muted text-[15px] leading-relaxed">{t('set.allergyHint')}</p>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map(([c, name]) => {
            const on = a.allergies.includes(c)
            return (
              <button key={c} type="button" aria-pressed={on} onClick={() => toggle(c)}
                className={`min-h-10 px-4 rounded-full border text-[15px] transition-colors ${on ? 'bg-primary/10 border-primary text-primary' : 'border-line text-muted hover:text-ink hover:border-ink/40'}`}>
                {on && '✓ '}{name[lang] || name.en}
              </button>
            )
          })}
        </div>
        <AllergyScan onApply={(codes) => save({ allergies: [...new Set([...a.allergies, ...codes])] })} />
        <label className="flex items-start justify-between gap-4 pt-4 border-t border-line cursor-pointer">
          <span><span className="block text-[16px]">{t('set.autoSwap')}</span><span className="block text-[13px] text-muted mt-1">{t('set.autoSwapHint')}</span></span>
          <input type="checkbox" role="switch" className="sr-only peer" checked={a.autoSwap} onChange={(e) => save({ autoSwap: e.target.checked })} />
          <span aria-hidden="true" className="relative shrink-0 w-12 h-7 rounded-full bg-line peer-checked:bg-primary transition-colors peer-focus-visible:ring-2 ring-primary/40 after:absolute after:top-1 after:left-1 after:w-5 after:h-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
        </label>
        <p className="text-[13px] text-muted">{t('set.allergyNote')}{saved && <span className="ml-2 text-[#3F5A2E]">{t('set.saved')}</span>}{err && <span className="ml-2 text-primary">{err}</span>}</p>
      </div>
    </section>
  )
}

// 从过敏检查结果识别：复制提示词 → 发给自己的 AI（附检查单照片）→ 把回复粘贴回来 → 预览后勾上
function AllergyScan({ onApply }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [paste, setPaste] = useState('')
  const [res, setRes] = useState(null)
  const [msg, setMsg] = useState('')
  const codes = ALLERGENS.map(([c]) => c)
  const name = (c) => { const n = ALLERGENS.find(([x]) => x === c)?.[1]; return n?.[lang] || n?.en || c }
  function read() {
    setMsg('')
    try {
      const j = extractJson(paste)
      const list = [...new Set([...(j.allergens ?? []), ...(j.found ?? []).map((f) => f.code)])].filter((c) => codes.includes(c))
      setRes({ list, found: j.found ?? [], unsure: j.unsure ?? [] })
      if (!list.length) setMsg(t('scan.none'))
    } catch { setMsg(t('scan.bad')) }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="justify-self-start btn-outline min-h-11">📋 {t('scan.open')}</button>
  return (
    <div className="rounded-xl border border-line bg-bg/60 p-4 grid gap-3">
      <p className="text-[15px] font-medium">{t('scan.open')}</p>
      <ol className="text-[14px] text-muted list-decimal pl-5 grid gap-1">
        <li>{t('scan.s1')}</li><li>{t('scan.s2')}</li><li>{t('scan.s3')}</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-10" onClick={async () => { await navigator.clipboard.writeText(allergyScanPrompt(lang)); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? t('scan.copied') : t('scan.copy')}</button>
        {AI_SITES.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noopener" className="btn-outline min-h-10">{s.name} ↗</a>)}
      </div>
      <textarea rows={4} className="input !h-auto py-2 resize-y" value={paste} onChange={(e) => { setPaste(e.target.value); setRes(null) }} placeholder={t('scan.ph')} aria-label={t('scan.ph')} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-outline min-h-10" disabled={!paste.trim()} onClick={read}>{t('scan.read')}</button>
        <button type="button" className="text-[14px] text-muted underline underline-offset-4" onClick={() => { setOpen(false); setRes(null); setPaste('') }}>{t('av.cancel')}</button>
        {msg && <span className="text-[14px] text-primary" aria-live="polite">{msg}</span>}
      </div>
      {res && res.list.length > 0 && (
        <div className="rounded-lg bg-card border border-line p-3 grid gap-2">
          <p className="text-[14px]">{t('scan.found')}</p>
          <div className="flex flex-wrap gap-2">{res.list.map((c) => <span key={c} className="rounded-full bg-primary/10 border border-primary text-primary text-[14px] px-3 py-1">{name(c)}</span>)}</div>
          {res.found.length > 0 && <p className="text-[12px] text-muted">{res.found.map((f) => `${f.item}${f.class ? ` (${f.class})` : ''}`).join(' · ')}</p>}
          {res.unsure.length > 0 && <p className="text-[12px] text-primary">{t('scan.unsure')}: {res.unsure.join('、')}</p>}
          <button type="button" className="btn-primary min-h-10 justify-self-start" onClick={() => { onApply(res.list); setOpen(false); setRes(null); setPaste('') }}>{t('scan.apply')}</button>
        </div>
      )}
    </div>
  )
}
