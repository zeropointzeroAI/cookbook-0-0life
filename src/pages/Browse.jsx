import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listItems, listCategories, updateItem, deleteItem } from '../lib/api.js'
import { useAllergy, loadSwaps, loadRecipeIngredients, blockedRecipes } from '../lib/allergy.js'
import { loadIngredientIndex } from '../lib/ingredients.js'
import { Masonry } from '../components/Cards.jsx'
import { PlusIcon } from '../components/Icons.jsx'

// 管理员在卡片下方的操作行：选择 / 隐藏·显示 / 推荐·取消推荐（编辑在菜谱详情页）
function AdminRow({ item, selected, onSelect, onChange }) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const act = async (patch) => {
    setBusy(true)
    try { await updateItem(item.id, patch); onChange() } catch (e) { alert(e.message) } finally { setBusy(false) }
  }
  const hidden = item.status !== 'published'
  const b = 'min-h-9 sm:min-h-10 px-3 sm:px-4 rounded-lg border border-line bg-card text-[13px] sm:text-[15px] hover:bg-white disabled:opacity-50'
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <label className="inline-flex items-center gap-1.5 min-h-9 pr-1 text-[13px] sm:text-[15px] cursor-pointer">
        <input type="checkbox" checked={selected} onChange={(e) => onSelect(e.target.checked)} className="w-4 h-4 accent-[#C84B1F]" />
        {t('ra.select')}
      </label>
      <button disabled={busy} className={b} onClick={() => act({ status: hidden ? 'published' : 'draft' })}>{hidden ? t('ra.show') : t('ra.hide')}</button>
      <button disabled={busy} className={b} onClick={() => act({ featured: !item.featured })}>{item.featured ? t('ra.unrecommend') : t('ra.recommend')}</button>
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
  const [sel, setSel] = useState(() => new Set())
  const [confirmDel, setConfirmDel] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const refresh = () => setTick((x) => x + 1)
  const toggleSel = (id, on) => setSel((s0) => { const n = new Set(s0); on ? n.add(id) : n.delete(id); return n })
  const delSelected = async () => {
    if (!confirmDel) { setConfirmDel(true); return }
    setDeleting(true)
    try { for (const id of sel) await deleteItem(id); setSel(new Set()) } catch (e) { alert(e.message) } finally { setDeleting(false); setConfirmDel(false); refresh() }
  }
  const toggleManage = () => { setManage((m) => !m); setSel(new Set()); setConfirmDel(false) }
  const admin = isAdmin && manage
  const key = type === 'recipe' ? 'category' : 'list'
  const active = params.get(key) || ''
  const items = useAsync(() => listItems({ type, limit: 300, drafts: admin }), [type, admin, tick])
  const cats = useAsync(() => listCategories(type), [type])
  // 过敏筛选：只在菜谱列表、设置了过敏食物时出现；打开后藏掉「含过敏原又没有替换」的菜谱
  const allergy = useAllergy()
  const canSafe = type === 'recipe' && allergy.allergies.length > 0
  const safeOn = canSafe && params.get('safe') === '1'
  const safeData = useAsync(() => (canSafe ? Promise.all([loadRecipeIngredients(), loadIngredientIndex(), loadSwaps()]) : Promise.resolve(null)), [canSafe])
  const blocked = safeData.data ? blockedRecipes(safeData.data[0], safeData.data[1], safeData.data[2], allergy.allergies) : new Set()

  const all = items.data ?? []
  const used = (cats.data ?? []).filter((c) => all.some((i) => i.categories.some((x) => x.id === c.id)))
  const tagSlug = params.get('tag') || ''
  const usedTags = [...new Map(all.flatMap((i) => i.tags || []).map((g) => [g.id, g])).values()].sort((a, b) => a.position - b.position)
  const byCat = active === '__draft' ? all.filter((i) => i.status !== 'published')
    : active ? all.filter((i) => i.categories.some((c) => c.slug === active)) : all
  const byTag = tagSlug ? byCat.filter((i) => (i.tags || []).some((g) => g.slug === tagSlug)) : byCat
  const shown = safeOn ? byTag.filter((i) => !blocked.has(i.id)) : byTag
  const hiddenN = byTag.filter((i) => blocked.has(i.id)).length
  const toggleSafe = () => { const n = new URLSearchParams(params); safeOn ? n.delete('safe') : n.set('safe', '1'); setParams(n) }
  const setTag = (slug) => { const n = new URLSearchParams(params); slug && slug !== tagSlug ? n.set('tag', slug) : n.delete('tag'); setParams(n) }
  const drafts = all.filter((i) => i.status !== 'published').length

  const chip = (slug, label) => (
    <button key={slug || 'all'} onClick={() => { const n = new URLSearchParams(params); slug ? n.set(key, slug) : n.delete(key); setParams(n) }} aria-pressed={active === slug}
      className={`min-h-11 px-4 rounded-full border text-[15px] whitespace-nowrap ${active === slug ? 'bg-ink text-white border-ink' : 'border-line bg-card hover:bg-white'}`}>
      {label}
    </button>
  )

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-10 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-[44px] sm:text-[60px] leading-none tracking-[-0.01em]">{type === 'recipe' ? t('list.recipes') : t('list.products')}</h1>
      </div>
      {isAdmin && (
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 px-5 py-4">
          <span className="text-[17px]">{t('ra.admin')}</span>
          <button onClick={toggleManage}
            className={`min-h-11 px-4 rounded-lg border text-[15px] ${manage ? 'bg-primary text-white border-primary' : 'border-primary/60 bg-card hover:bg-white'}`}>
            {manage ? t('ra.done') : t('ra.manage')}
          </button>
          {manage && <>
            <span className="text-muted text-[15px]">{t('ra.selected').replace('{n}', sel.size)}</span>
            <button disabled={!sel.size || deleting} onClick={delSelected} onBlur={() => setConfirmDel(false)}
              className={`min-h-11 px-4 rounded-lg text-white text-[15px] ${confirmDel ? 'bg-red-600' : 'bg-red-500'} disabled:opacity-50`}>
              {confirmDel ? t('ra.confirmDelete').replace('{n}', sel.size) : t('ra.deleteSelected')}
            </button>
          </>}
          <Link to="/recipes/new" className="ml-auto min-h-11 px-4 rounded-lg border border-line bg-card hover:bg-white text-[15px] inline-flex items-center gap-1"><PlusIcon />{t('ra.new')}</Link>
        </div>
      )}
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {chip('', t('list.all'))}
        {admin && drafts > 0 && chip('__draft', `${t('ra.hidden')} (${drafts})`)}
        {used.map((c) => chip(c.slug, pick(c.name)))}
      </div>
      {usedTags.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {usedTags.map((g) => (
            <button key={g.id} type="button" onClick={() => setTag(g.slug)} aria-pressed={tagSlug === g.slug}
              className={`min-h-9 px-3 rounded-full text-[14px] whitespace-nowrap ${tagSlug === g.slug ? 'bg-primary text-white' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}>#{pick(g.name)}</button>
          ))}
        </div>
      )}
      {canSafe && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={toggleSafe} aria-pressed={safeOn}
            className={`min-h-10 px-4 rounded-full border text-[14px] inline-flex items-center gap-2 ${safeOn ? 'bg-primary text-white border-primary' : 'border-primary/50 text-primary bg-card hover:bg-primary/5'}`}>
            <span aria-hidden="true" className={`w-4 h-4 rounded border grid place-items-center text-[11px] ${safeOn ? 'bg-white text-primary border-white' : 'border-primary'}`}>{safeOn ? '✓' : ''}</span>
            {t('alg.safeOnly')}
          </button>
          {safeData.data && <span className="text-[13px] text-muted">{safeOn ? t('alg.hidden').replace('{n}', String(hiddenN)) : t('alg.wouldHide').replace('{n}', String(hiddenN))}</span>}
        </div>
      )}
      <div className="mt-8">
        {items.loading && !items.data ? <p className="text-muted">{t('common.loading')}</p>
          : items.error ? <p className="text-primary">{t('common.error')}{items.error.message}</p>
          : shown.length ? <Masonry items={shown} cols={type === 'recipe' ? 'columns-2 lg:columns-3' : 'columns-2 lg:columns-3 xl:columns-4'}
              below={admin ? (it) => <AdminRow item={it} selected={sel.has(it.id)} onSelect={(on) => toggleSel(it.id, on)} onChange={refresh} /> : null} />
          : <p className="text-muted">{t('list.empty')}</p>}
      </div>
    </main>
  )
}
