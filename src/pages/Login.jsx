import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { GOOGLE_LOGIN_ENABLED } from '../config.js'
import { GoogleIcon, MailIcon } from '../components/Icons.jsx'

export default function Login() {
  const { t } = useI18n()
  const { user, signInWithEmail, signInWithGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ busy: false, sent: false, error: '' })
  if (user) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setState({ busy: true, sent: false, error: '' })
    const { error } = await signInWithEmail(email.trim())
    setState({ busy: false, sent: !error, error: error?.message ?? '' })
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <h1 className="font-serif text-4xl leading-tight">{t('auth.title')}</h1>
      <div className="card p-6 mt-8">
        {GOOGLE_LOGIN_ENABLED && (
          <>
            <button className="btn-outline w-full" onClick={() => signInWithGoogle()}><GoogleIcon /> {t('auth.google')}</button>
            <p className="text-center text-sm text-muted my-4">{t('auth.or')}</p>
          </>
        )}
        <form onSubmit={submit} className="grid gap-3">
          <label htmlFor="email" className="text-sm font-medium">{t('auth.emailLabel')}</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <p className="text-sm text-muted">{t('auth.emailHint')}</p>
          <button className="btn-primary mt-2" disabled={state.busy}><MailIcon /> {t('auth.sendLink')}</button>
        </form>
        {state.sent && <p role="status" className="mt-4 text-sm">{t('auth.sent')}</p>}
        {state.error && <p role="alert" className="mt-4 text-sm text-primary">{t('common.error')}{state.error}</p>}
      </div>
    </main>
  )
}
