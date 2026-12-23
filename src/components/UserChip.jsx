import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { isFollowing, setFollow } from '../lib/api.js'
import Avatar from './Avatar.jsx'

// 作者：头像 + 名字；鼠标移上去（手机点一下头像）弹出小卡片：查看主页 / + 关注
export default function UserChip({ user: u, size = 36 }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState(false)
  const timer = useRef(null)
  const ref = useRef(null)
  const me = user?.id === u?.id
  useEffect(() => { if (open && user && !me) isFollowing(user.id, u.id).then(setF) }, [open, user, me, u?.id])
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', off)
    return () => document.removeEventListener('pointerdown', off)
  }, [open])
  if (!u) return null
  const to = `/u/${u.handle || u.id}`
  const show = () => { clearTimeout(timer.current); setOpen(true) }
  const hide = () => { timer.current = setTimeout(() => setOpen(false), 250) }
  const follow = async () => { if (!user) { nav('/login'); return } await setFollow(u.id, !f).catch(() => {}); setF(!f) }
  return (
    <span ref={ref} className="relative inline-flex items-center gap-2 text-muted text-[15px]" onMouseEnter={show} onMouseLeave={hide}>
      <button type="button" className="rounded-full" aria-haspopup="dialog" aria-expanded={open} onClick={(e) => { e.preventDefault(); setOpen((x) => !x) }}>
        <Avatar user={u} size={size} />
      </button>
      <Link to={to} className="truncate hover:text-primary">{t('card.by')} {u.display_name || (u.handle ? `@${u.handle}` : '0.0_Cook')}</Link>
      {open && (
        <span role="dialog" className="absolute left-0 top-full mt-2 z-50 w-60 card shadow-lg p-4 grid gap-3 text-left">
          <span className="flex items-center gap-3">
            <Avatar user={u} size={48} />
            <span className="min-w-0"><b className="block text-ink font-medium truncate">{u.display_name || '—'}</b>{u.handle && <span className="block text-[13px] truncate">@{u.handle}</span>}</span>
          </span>
          <span className="flex gap-2">
            <Link to={to} className="flex-1 h-10 rounded-lg border border-line bg-card hover:bg-white inline-flex items-center justify-center text-[14px] text-ink">{t('pf.viewProfile')}</Link>
            {!me && <button type="button" onClick={follow} className={`flex-1 h-10 rounded-lg text-[14px] ${f ? 'border border-line bg-card text-ink' : 'bg-primary text-white'}`}>{f ? t('pf.unfollow') : t('pf.follow')}</button>}
          </span>
        </span>
      )}
    </span>
  )
}
