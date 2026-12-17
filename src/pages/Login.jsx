import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { SUPABASE_URL, SUPABASE_ANON_KEY, isConfigured } from '../config.js'
import { GoogleIcon, MailIcon } from '../components/Icons.jsx'

// 问 Supabase 开了哪些第三方登录：后台打开 Google 后，按钮自动出现，不用改代码
function useProviders() {
  const [providers, setProviders] = useState({ google: false, loaded: false })
  useEffect(() => {
    if (!isConfigured) { setProviders({ google: false, loaded: true }); return }
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } })
      .then((r) => (r.ok ? r.json() : {}))
      .then((s) => setProviders({ google: Boolean(s?.external?.google), loaded: true }))
      .catch(() => setProviders({ google: false, loaded: true }))
  }, [])
  return providers
}

const PHOTOS = ['pizza', 'omelette', 'kimchi-stew', 'hero-quesadilla']

export default function Login() {
  const { t } = useI18n()
  const { user, signInWithEmail, signInWithGoogle } = useAuth()
  const providers = useProviders()
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ busy: false, sent: false, error: '' })
  if (user) return <Navigate to="/" replace />

  const base = import.meta.env.BASE_URL

  const submit = async (e) => {
    e.preventDefault()
    setState({ busy: true, sent: false, error: '' })
    const { error } = await signInWithEmail(email.trim())
    setState({ busy: false, sent: !error, error: error?.message ?? '' })
  }

  const google = async () => {
    setState({ busy: true, sent: false, error: '' })
    const { error } = await signInWithGoogle()
    if (error) setState({ busy: false, sent: false, error: error.message })
  }

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-8 sm:py-16">
      <div className="grid lg:grid-cols-2 gap-0 overflow-hidden rounded-2xl border border-line bg-card min-h-[640px]">
        {/* 左：菜谱照片拼贴（手机上隐藏） */}
        <div className="relative hidden lg:block bg-ink">
          <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-1">
            {PHOTOS.map((p) => <img key={p} src={`${base}img/${p}.jpg`} alt="" className="w-full h-full object-cover" />)}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute left-12 right-12 bottom-12 text-white">
            <p className="text-[13px] tracking-[0.3em] uppercase text-white/80">{t('home.eyebrow')}</p>
            <p className="font-serif text-5xl leading-[1.05] mt-4">{t('auth.sideTitle')}</p>
            <p className="mt-4 text-lg text-white/85">{t('auth.sideBody')}</p>
          </div>
        </div>

        {/* 右：登录 */}
        <div className="flex items-center justify-center px-6 py-12 sm:px-16">
          <div className="w-full max-w-[420px]">
            <h1 className="font-serif text-[40px] sm:text-5xl leading-[1.05] tracking-[-0.01em]">{t('auth.title')}</h1>
            <p className="mt-3 text-muted text-[17px]">{t('auth.subtitle')}</p>

            {state.sent ? (
              <div role="status" className="mt-10 rounded-xl border border-line bg-bg p-6">
                <MailIcon width={28} height={28} className="text-primary" />
                <p className="font-serif text-2xl mt-4">{t('auth.checkTitle')}</p>
                <p className="mt-2 text-muted">{t('auth.sent')} <span className="text-ink font-medium break-all">{email}</span></p>
                <button className="mt-6 text-primary underline underline-offset-4" onClick={() => setState({ busy: false, sent: false, error: '' })}>{t('auth.useOther')}</button>
              </div>
            ) : (
              <>
                {providers.google && (
                  <>
                    <button className="btn-outline w-full min-h-[52px] mt-10 text-base" onClick={google} disabled={state.busy}>
                      <GoogleIcon /> {t('auth.google')}
                    </button>
                    <div className="flex items-center gap-4 my-6 text-sm text-muted">
                      <span className="h-px flex-1 bg-line" />{t('auth.or')}<span className="h-px flex-1 bg-line" />
                    </div>
                  </>
                )}
                <form onSubmit={submit} className={`grid gap-3 ${providers.google ? '' : 'mt-10'}`}>
                  <label htmlFor="email" className="text-sm font-medium">{t('auth.emailLabel')}</label>
                  <input id="email" type="email" required autoComplete="email" className="input min-h-[52px]" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                  <button className="btn-primary min-h-[52px] mt-1 text-base" disabled={state.busy}><MailIcon /> {t('auth.sendLink')}</button>
                  <p className="text-sm text-muted">{t('auth.emailHint')}</p>
                </form>
              </>
            )}
            {state.error && <p role="alert" className="mt-4 text-sm text-primary">{t('common.error')}{state.error}</p>}
            <p className="mt-10 text-[13px] text-muted">{t('auth.terms')} <a className="underline underline-offset-2" href={`${base}terms.html`}>{t('auth.termsLink')}</a> · <a className="underline underline-offset-2" href={`${base}privacy.html`}>{t('auth.privacyLink')}</a></p>
          </div>
        </div>
      </div>
    </main>
  )
}
