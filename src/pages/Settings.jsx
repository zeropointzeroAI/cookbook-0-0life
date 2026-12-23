import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { getProfile, updateMyProfile } from '../lib/api.js'
import { COUNTRIES, countryName } from '../lib/countries.js'
import AvatarEditor from '../components/AvatarEditor.jsx'
import Avatar from '../components/Avatar.jsx'
import Flag from '../components/Flag.jsx'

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

      {/* #5：过敏食物替换，以后在这里做 */}
      <section className="card p-5 sm:p-7 opacity-70">
        <h2 className="font-serif text-2xl">{t('set.allergy')}</h2>
        <p className="mt-2 text-muted text-[15px]">{t('set.allergyHint')}</p>
      </section>
    </main>
  )
}
