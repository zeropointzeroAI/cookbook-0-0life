import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useI18n } from '../lib/i18n.jsx'
import { TrashIcon } from './Icons.jsx'

// 管理后台：网站留言（新的在前，可标记已处理、删除）
export default function ContactInbox() {
  const { t, lang } = useI18n()
  const [rows, setRows] = useState(null)
  const [msg, setMsg] = useState('')
  const load = async () => {
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200)
    if (error) setMsg(t('common.error') + error.message); else setRows(data)
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const fmt = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : lang, { dateStyle: 'medium', timeStyle: 'short' })
  const toggle = async (r) => { await supabase.from('contact_messages').update({ handled: !r.handled }).eq('id', r.id); load() }
  const remove = async (r) => { if (window.confirm(t('contact.confirmDelete'))) { await supabase.from('contact_messages').delete().eq('id', r.id); load() } }

  if (!rows) return <p className="mt-4 text-muted">{msg || t('common.loading')}</p>
  if (!rows.length) return <p className="mt-4 text-muted">{t('contact.none')}</p>
  return (
    <ul className="mt-4 card divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id} className={`px-5 py-4 ${r.handled ? 'opacity-60' : ''}`}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className={`text-xs px-2 py-0.5 rounded-full border ${r.topic === 'partner' ? 'border-primary text-primary' : 'border-line text-muted'}`}>{t(`contact.topic.${r.topic}`)}</span>
            <span className="font-medium">{r.name}</span>
            <a className="text-sm underline" href={`mailto:${r.email}`}>{r.email}</a>
            <span className="text-sm text-muted ml-auto">{fmt.format(new Date(r.created_at))}</span>
          </div>
          <p className="mt-2 whitespace-pre-wrap">{r.message}</p>
          <div className="mt-3 flex gap-2">
            <button className="btn-outline min-h-10 px-4 text-sm" onClick={() => toggle(r)}>{r.handled ? t('contact.unhandle') : t('contact.handle')}</button>
            <button className="btn-outline min-h-10 px-3" aria-label={t('cat.delete')} onClick={() => remove(r)}><TrashIcon /></button>
          </div>
        </li>
      ))}
    </ul>
  )
}
