import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import HeroEditor from '../components/HeroEditor.jsx'
import RankingEditor from '../components/RankingEditor.jsx'
import CategoryEditor from '../components/CategoryEditor.jsx'
import ContactInbox from '../components/ContactInbox.jsx'
import ProductImporter from '../components/ProductImporter.jsx'
import ProductManager from '../components/ProductManager.jsx'
import ReviewQueue from '../components/ReviewQueue.jsx'
import IngredientImporter from '../components/IngredientImporter.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { supabase } from '../lib/supabase.js'
import { ShieldIcon } from '../components/Icons.jsx'

// P0：成员与角色。P1 会加上 KV 编辑、分类管理、内容审核。
export default function Admin() {
  const { t, lang } = useI18n()
  const { ready, isAdmin, isSuper, user } = useAuth()
  const [members, setMembers] = useState(null)
  const [error, setError] = useState('')
  const [productsKey, setProductsKey] = useState(0)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const loc = useLocation()
  useEffect(() => { if (loc.hash && ready) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 300) }, [loc.hash, ready])

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_list_members')
    if (error) setError(error.message)
    else { setError(''); setMembers(data) }
  }, [])

  useEffect(() => { if (isAdmin) load() }, [isAdmin, load])

  if (!ready) return <main className="max-w-5xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!isAdmin) return <main className="max-w-5xl mx-auto px-4 py-16"><p className="card p-6">{t('admin.onlyAdmins')}</p></main>

  const run = async (fn, args) => {
    setBusy(true)
    const { error } = await supabase.rpc(fn, args)
    setBusy(false)
    if (error) setError(error.message)
    else { setEmail(''); await load() }
  }

  const roleLabel = (m) => m.is_super ? t('admin.role.super') : m.is_admin ? t('admin.role.admin') : t('admin.role.member')
  const fmt = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : lang, { dateStyle: 'medium' })

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <h1 className="font-serif text-4xl sm:text-5xl">{t('admin.title')}</h1>
      <nav className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-b border-line text-[15px]" aria-label="admin">
        {[['review', '待整理'], ['ingredients', '批量导入食材'], ['messages', t('admin.contact')], ['hero', t('admin.hero')], ['products', t('admin.products')], ['rankings', t('admin.rankings')]].map(([id, label]) => (
          <a key={id} href={`#/admin#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }} className="py-3 text-muted hover:text-ink">{label}</a>
        ))}
      </nav>

      <section id="review" className="mt-10 scroll-mt-32">
        <h2 className="font-serif text-2xl">待整理</h2>
        <ReviewQueue />
      </section>

      <section id="ingredients" className="mt-14 scroll-mt-32">
        <h2 className="font-serif text-2xl">批量导入食材</h2>
        <IngredientImporter />
      </section>

      <section id="messages" className="mt-14 scroll-mt-32">
        <h2 className="font-serif text-2xl">{t('admin.contact')}</h2>
        <ContactInbox />
      </section>

      <section id="hero" className="mt-14 scroll-mt-32">
        <h2 className="font-serif text-2xl">{t('admin.hero')}</h2>
        <HeroEditor />
      </section>

      <section id="products" className="mt-14 scroll-mt-32">
        <h2 className="font-serif text-2xl">{t('admin.importProducts')}</h2>
        <ProductImporter onDone={() => setProductsKey((k) => k + 1)} />
        <h2 className="font-serif text-2xl mt-10">{t('admin.products')}</h2>
        <ProductManager reloadKey={productsKey} />
      </section>

      <section id="categories" className="mt-14 scroll-mt-32">
        <h2 className="font-serif text-2xl">{t('admin.categories')}</h2>
        <CategoryEditor />
      </section>

      <section id="rankings" className="mt-14 scroll-mt-32">
        <h2 className="font-serif text-2xl">{t('admin.rankings')}</h2>
        <RankingEditor />
      </section>

      <section className="mt-14">
        <h2 className="font-serif text-2xl">{t('admin.grantTitle')}</h2>
        {isSuper ? (
          <form className="mt-4 card p-5 grid gap-3 sm:grid-cols-[1fr_auto] items-start" onSubmit={(e) => { e.preventDefault(); run('grant_admin', { target_email: email.trim() }) }}>
            <div>
              <label htmlFor="grant-email" className="sr-only">Email</label>
              <input id="grant-email" type="email" required className="input" placeholder="friend@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <p className="text-sm text-muted mt-2">{t('admin.grantHint')}</p>
            </div>
            <button className="btn-primary" disabled={busy}><ShieldIcon /> {t('admin.grant')}</button>
          </form>
        ) : <p className="mt-4 text-muted">{t('admin.onlySuper')}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-primary">{t('common.error')}{error}</p>}
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl">{t('admin.members')}</h2>
        {!members ? <p className="mt-4 text-muted">{t('common.loading')}</p> : members.length === 0 ? <p className="mt-4 text-muted">{t('admin.empty')}</p> : (
          <ul className="mt-4 card divide-y divide-line">
            {members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{m.display_name || m.email}</p>
                  <p className="text-sm text-muted truncate">{m.email} · {t('admin.joined')} {fmt.format(new Date(m.created_at))}</p>
                </div>
                <span className={`text-sm px-3 py-1 rounded-full border ${m.is_super || m.is_admin ? 'border-primary text-primary' : 'border-line text-muted'}`}>{roleLabel(m)}</span>
                {isSuper && !m.is_super && m.id !== user.id && (
                  m.is_admin
                    ? <button className="btn-outline min-h-10 px-4 text-sm" disabled={busy} onClick={() => run('revoke_admin', { target_user: m.id })}>{t('admin.revoke')}</button>
                    : <button className="btn-outline min-h-10 px-4 text-sm" disabled={busy} onClick={() => run('grant_admin', { target_email: m.email })}>{t('admin.grant')}</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
