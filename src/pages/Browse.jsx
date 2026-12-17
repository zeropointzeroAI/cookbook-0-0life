import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listItems, listCategories, updateItem, deleteItem } from '../lib/api.js'
import { Masonry } from '../components/Cards.jsx'
import { PencilIcon, PlusIcon, StarIcon, TrashIcon } from '../components/Icons.jsx'

// 管理员在卡片上方的工具条：编辑 / 精选 / 发布·下架 / 删除（删除需再点一次确认）
function AdminBar({ item, onChange }) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const act = async (fn) => {
    setBusy(true)
    try { await fn(); onChange() } catch (e) { alert(e.message) } finally { setBusy(false); setConfirm(false) }
  }
  const draft = item.status !== 'published'
  const b = 'min-h-9 px-2.5 rounded-full text-[13px] inline-flex items-center gap-1 border transition-colors disabled:opacity-50'
  return (
    <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-t-xl bg-ink/90 text-white" onClick={(e) => e.stopPropagation()}>
      {draft && <span className="px-2 py-0.5 rounded-full bg-white/15 text-[12px]">{t('ra.draft')}</span>}
      <Link to={`/${item.type === 'recipe' ? 'recipes' : 'products'}/${item.id}/edit`} className={`${b} border-white/30 hover:bg-white/10`}><PencilIcon width={14} height={14} />{t('ra.edit')}</Link>
      <button disabled={busy} aria-pressed={item.featured} title={t('ra.featured')}
        onClick={() => act(() => updateItem(item.id, { featured: !item.featured }))}
        className={`${b} ${item.featured ? 'bg-primary border-primary' : 'border-white/30 hover:bg-white/10'}`}>
        <StarIcon width={14} height={14} filled={item.featured} />{t('ra.featured')}
      </button>
      <button disabled={busy} onClick={() => act(() => updateItem(item.id, { status: draft ? 'published' : 'draft' }))}
        className={`${b} border-white/30 hover:bg-white/10`}>{draft ? t('ra.publish') : t('ra.unpublish')}</button>
      <button disabled={busy} onClick={() => confirm ? act(() => deleteItem(item.id)) : setConfirm(true)}
        onBlur={() => setConfirm(false)}
        className={`${b} ml-auto ${confirm ? 'bg-red-600 border-red-600' : 'border-white/30 hover:bg-white/10'}`}>
        <TrashIcon width={14} height={14} />{confirm ? t('ra.confirmDelete') : t('ra.delete')}
      </button>
    </div>
  )
}

// 全部菜谱 / 全部产品：分类筛选 + 瀑布流
export default function Browse({ type }) {
  const { t, pick } = useI18n()
  const { isAdmin: isAdminUser } = useAuth()
  const isAdmin = isAdminUser && type === 'recipe'  // 目前只给菜谱页开管理
  const [params, setParams] = useSearchParams()
  const [manage, setManage] = useState(false)
  const [tick, setTick] = useState(0)
  const admin = isAdmin && manage
  const key = type === 'recipe' ? 'category' : 'list'
  const active = params.get(key) || ''
  const items = useAsync(() => listItems({ type, limit: 300, drafts: admin }), [type, admin, tick])
  const cats = useAsync(() => listCategories(type), [type])

  const all = items.data ?? []
  const used = (cats.data ?? []).filter((c) => all.some((i) => i.categories.some((x) => x.id === c.id)))
  const shown = active === '__draft' ? all.filter((i) => i.status !== 'published')
    : active ? all.filter((i) => i.categories.some((c) => c.slug === active)) : all
  const drafts = all.filter((i) => i.status !== 'published').length

  const chip = (slug, label) => (
    <button key={slug || 'all'} onClick={() => setParams(slug ? { [key]: slug } : {})} aria-pressed={active === slug}
      className={`min-h-11 px-4 rounded-full border text-[15px] whitespace-nowrap ${active === slug ? 'bg-ink text-white border-ink' : 'border-line bg-card hover:bg-white'}`}>
      {label}
    </button>
  )

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-10 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-[44px] sm:text-[60px] leading-none tracking-[-0.01em]">{type === 'recipe' ? t('list.recipes') : t('list.products')}</h1>
        {isAdmin && (
          <div className="flex items-center gap-2">
            {<Link to="/recipes/new" className="btn min-h-11 px-4 border border-line bg-card hover:bg-white"><PlusIcon />{t('ra.new')}</Link>}
            <button onClick={() => setManage((m) => !m)} aria-pressed={manage}
              className={`btn min-h-11 px-4 border ${manage ? 'bg-primary text-white border-primary' : 'border-line bg-card hover:bg-white'}`}>
              <PencilIcon />{manage ? t('ra.done') : t('ra.manage')}
            </button>
          </div>
        )}
      </div>
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {chip('', t('list.all'))}
        {admin && drafts > 0 && chip('__draft', `${t('ra.draft')} (${drafts})`)}
        {used.map((c) => chip(c.slug, pick(c.name)))}
      </div>
      <div className="mt-8">
        {items.loading && !items.data ? <p className="text-muted">{t('common.loading')}</p>
          : items.error ? <p className="text-primary">{t('common.error')}{items.error.message}</p>
          : shown.length ? <Masonry items={shown} cols={type === 'recipe' ? 'columns-2 lg:columns-3' : 'columns-2 lg:columns-3 xl:columns-4'}
              top={admin ? (it) => <AdminBar item={it} onChange={() => setTick((x) => x + 1)} /> : null} />
          : <p className="text-muted">{t('list.empty')}</p>}
      </div>
    </main>
  )
}
