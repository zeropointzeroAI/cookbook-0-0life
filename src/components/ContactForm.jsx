import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useI18n } from '../lib/i18n.jsx'
import { CONTACT_EMAIL } from '../config.js'

export const CONTACT_TAG = '[0.0_Cook 网站留言]'
const TOPICS = ['partner', 'feedback', 'other']

// 联系我们：存进数据库（后台可看），并发一封标题带「[0.0_Cook 网站留言]」的邮件
export default function ContactForm() {
  const { t, lang } = useI18n()
  const [f, setF] = useState({ name: '', email: '', topic: 'partner', message: '', website: '' })
  const [state, setState] = useState('idle') // idle | sending | sent | error
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (f.website) { setState('sent'); return } // 机器人填了隐藏栏：假装成功
    setState('sending')
    const row = { name: f.name.trim(), email: f.email.trim(), topic: f.topic, message: f.message.trim(), lang, page: window.location.href }
    const jobs = [supabase.from('contact_messages').insert(row).then(({ error }) => { if (error) throw error })]
    if (CONTACT_EMAIL) {
      jobs.push(fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: `${CONTACT_TAG} ${t(`contact.topic.${f.topic}`)} · ${row.name}`,
          _template: 'table', _captcha: 'false', _replyto: row.email,
          '来源 Source': '0.0_Cook 网站「联系我们」', '类型 Topic': t(`contact.topic.${f.topic}`),
          '姓名 Name': row.name, '邮箱 Email': row.email, '留言 Message': row.message,
        }),
      }).then((r) => { if (!r.ok) throw new Error(r.status) }))
    }
    const res = await Promise.allSettled(jobs)
    if (res.some((r) => r.status === 'fulfilled')) { setState('sent'); setF({ name: '', email: '', topic: 'partner', message: '', website: '' }) }
    else setState('error')
  }

  if (state === 'sent') return <p role="status" className="card p-6 text-lg">{t('contact.sent')}</p>
  return (
    <form onSubmit={submit} className="card p-6 sm:p-8 grid gap-4 max-w-3xl">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="text-sm">{t('contact.name')}
          <input className="input mt-1" required maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} />
        </label>
        <label className="text-sm">{t('contact.email')}
          <input className="input mt-1" type="email" required maxLength={200} autoComplete="email" value={f.email} onChange={set('email')} />
        </label>
      </div>
      <fieldset>
        <legend className="text-sm">{t('contact.topic')}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {TOPICS.map((k) => (
            <button type="button" key={k} aria-pressed={f.topic === k} onClick={() => setF({ ...f, topic: k })}
              className={`min-h-11 px-4 rounded-full border ${f.topic === k ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{t(`contact.topic.${k}`)}</button>
          ))}
        </div>
      </fieldset>
      <label className="text-sm">{t('contact.message')}
        <textarea className="input mt-1 min-h-36" required maxLength={4000} value={f.message} onChange={set('message')} />
      </label>
      {/* 防机器人：人看不到这个栏 */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={f.website} onChange={set('website')} />
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn-primary" disabled={state === 'sending'}>{state === 'sending' ? t('contact.sending') : t('contact.send')}</button>
        {state === 'error' && <p role="alert" className="text-sm text-primary">{t('contact.error')}</p>}
      </div>
    </form>
  )
}
