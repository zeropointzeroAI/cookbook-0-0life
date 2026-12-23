import Avatar from './Avatar.jsx'
import { useMyProfile } from '../lib/useMyProfile.js'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { MenuIcon, GlobeIcon, ChevronDown, CloseIcon } from './Icons.jsx'

function useOutsideClose(open, setOpen) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, setOpen])
  return ref
}

function LangMenu() {
  const { lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useOutsideClose(open, setOpen)
  const current = LANGS.find((l) => l.code === lang)
  return (
    <div className="relative" ref={ref}>
      <button className="flex items-center gap-2 min-h-11 px-2 text-[17px]" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        <GlobeIcon /> <span className="hidden sm:inline">{current.label}</span><span className="sm:hidden uppercase text-sm">{current.code}</span> <ChevronDown />
      </button>
      {open && (
        <ul role="listbox" className="absolute right-0 mt-1 w-40 card shadow-lg py-1 z-50">
          {LANGS.map((l) => (
            <li key={l.code}>
              <button role="option" aria-selected={l.code === lang} className={`w-full text-left px-4 py-2.5 hover:bg-bg ${l.code === lang ? 'text-primary' : ''}`} onClick={() => { setLang(l.code); setOpen(false) }}>{l.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AccountMenu() {
  const { t } = useI18n()
  const { user, isAdmin, signOut } = useAuth()
  const me = useMyProfile()
  const [open, setOpen] = useState(false)
  const ref = useOutsideClose(open, setOpen)
  if (!user) return <Link to="/login" className="btn-outline min-h-10 px-4 whitespace-nowrap">{t('auth.signIn')}</Link>
  const name = me?.display_name || user.user_metadata?.full_name || user.email
  return (
    <div className="relative" ref={ref}>
      <div className="flex items-center">
        {/* 点头像直接进「我的主页」；旁边的小箭头打开菜单（设置 / 后台 / 退出） */}
        <Link to={`/u/${me?.handle || user.id}`} className="flex items-center min-h-11" title={`${name} · ${t('pf.me')}`} aria-label={t('pf.me')}>
          <Avatar user={me || { id: user.id }} size={36} />
        </Link>
        <button className="min-h-11 min-w-8 grid place-items-center text-muted hover:text-ink" aria-haspopup="menu" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
      {open && (
        <div role="menu" className="absolute right-0 mt-1 w-56 card shadow-lg py-1 z-50">
          <p className="px-4 py-2 text-sm text-muted truncate">{user.email}</p>
          <Link role="menuitem" to={`/u/${me?.handle || user.id}`} className="block px-4 py-2.5 hover:bg-bg" onClick={() => setOpen(false)}>{t('pf.me')}</Link>
          <Link role="menuitem" to="/settings" className="block px-4 py-2.5 hover:bg-bg" onClick={() => setOpen(false)}>{t('pf.settings')}</Link>
          {isAdmin && <Link role="menuitem" to="/admin" className="block px-4 py-2.5 hover:bg-bg" onClick={() => setOpen(false)}>{t('nav.admin')}</Link>}
          <button role="menuitem" className="w-full text-left px-4 py-2.5 hover:bg-bg" onClick={() => { setOpen(false); signOut() }}>{t('auth.signOut')}</button>
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { t } = useI18n()
  const { isAdmin, user } = useAuth()
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  useEffect(() => setDrawer(false), [loc.pathname])
  const links = [
    { to: '/', label: t('nav.home') },
    { to: '/mission', label: t('mission.nav') },
    { to: '/recipes', label: t('nav.recipes') },
    { to: '/library', label: t('nav.library') },
    { to: '/products', label: t('nav.products') },
    { to: '/shelf', label: t('nav.shelf') },
    ...(user ? [{ to: '/plan', label: t('plan.nav') }] : []),
    ...(isAdmin ? [{ to: '/admin', label: t('nav.admin') }] : []),
  ]
  return (
    <header className="border-b border-line bg-bg/95 backdrop-blur sticky top-0 z-40">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 h-[76px] sm:h-[100px] flex items-center gap-4 sm:gap-8">
        <button className="min-h-11 min-w-11 grid place-items-center -ml-2" aria-label="Menu" onClick={() => setDrawer(true)}><MenuIcon width={22} height={22} /></button>
        <Link to="/" className="font-serif text-[22px] sm:text-[28px] font-medium tracking-[-0.01em] whitespace-nowrap">0.0_Cook</Link>
        <div className="ml-auto flex items-center gap-1 sm:gap-4">
          <LangMenu />
          <AccountMenu />
        </div>
      </div>
      {/* 菜单直接挂到页面最外层：顶栏的毛玻璃效果会把 fixed 元素限制在顶栏里 */}
      {drawer && createPortal(
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setDrawer(false)} />
          <nav className="absolute left-0 top-0 bottom-0 w-[min(320px,85vw)] bg-bg p-6 flex flex-col gap-1 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <span className="font-serif text-2xl">0.0_LiFE</span>
              <button className="min-h-11 min-w-11 grid place-items-center" aria-label="Close" onClick={() => setDrawer(false)}><CloseIcon /></button>
            </div>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end className={({ isActive }) => `px-3 py-3 rounded-md text-lg ${isActive ? 'bg-card text-primary' : 'hover:bg-card'}`}>{l.label}</NavLink>
            ))}
          </nav>
        </div>,
        document.body,
      )}
    </header>
  )
}
