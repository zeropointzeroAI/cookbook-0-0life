import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getRankNode, getIngredient, getRecipesUsingNames, listItems, updateRankNode, saveIngredientRanking, uploadImage, imgUrl } from '../lib/api.js'
import { spriteURL } from '../lib/sprites.js'
import { Price, RecipeCard } from '../components/Cards.jsx'
import { ArrowUpIcon, ArrowDownIcon, TrashIcon } from '../components/Icons.jsx'

const Pixel = ({ icon, size = 56 }) => icon
  ? <img src={spriteURL(icon.split(',')[0])} alt="" width={size} height={size} style={{ imageRendering: 'pixelated' }} />
  : null

// 排行里的一张产品卡：右上角是名次
function RankCard({ product, n }) {
  const { pick } = useI18n()
  return (
    <Link to={`/products/${product.id}`} className="group card p-2.5 sm:p-3 block min-w-0 hover:border-ink">
      <div className="relative aspect-square rounded-md overflow-hidden bg-white border border-line">
        {product.cover_url
          ? <img src={imgUrl(product.cover_url)} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          : <span className="absolute inset-0 grid place-items-center font-serif text-3xl text-muted bg-bg">{(product.product?.brand || pick(product.title)).slice(0, 2).toUpperCase()}</span>}
        <span className={`absolute top-1.5 right-1.5 min-w-7 h-7 px-1.5 rounded-full grid place-items-center text-[14px] font-medium tabular-nums ${n === 1 ? 'bg-primary text-white' : 'bg-card/95 text-ink border border-line'}`}>{n}</span>
      </div>
      {product.product?.brand && <p className="eyebrow !text-[11px] sm:!text-[12px] mt-2.5 truncate">{product.product.brand}</p>}
      <p className="mt-1 leading-snug line-clamp-2 text-[14px] sm:text-[15px]">{pick(product.title)}</p>
      <p className="mt-1 text-[14px] sm:text-[15px]"><Price product={product.product} /></p>
    </Link>
  )
}

// 管理员：照片 + 三语简介 + 排行（↑↓ 调名次、搜索加入、移除）
function AdminPanel({ node, ingredientId, ranking, onSaved }) {
  const { t, pick } = useI18n()
  const { user } = useAuth()
  const [image, setImage] = useState(node.image_url || '')
  const [blurb, setBlurb] = useState(node.blurb || {})
  const [list, setList] = useState(ranking.map((r) => r.product))
  const [all, setAll] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { listItems({ type: 'product', limit: 500, drafts: true }).then(setAll).catch(() => {}) }, [])

  const move = (k, d) => setList((a) => { const b = [...a]; const j = k + d; if (j < 0 || j >= b.length) return a; [b[k], b[j]] = [b[j], b[k]]; return b })
  const hits = q.trim() ? all.filter((p) => !list.some((x) => x.id === p.id) && JSON.stringify(p.title).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : []
  const upload = async (f) => { if (!f) return; setBusy(true); try { setImage(await uploadImage(f, user.id, 'categories')) } catch (e) { setMsg(e.message) } finally { setBusy(false) } }
  const save = async () => {
    setBusy(true); setMsg('')
    try {
      await updateRankNode(node.id, { image_url: image || null, blurb })
      if (ingredientId) await saveIngredientRanking(ingredientId, list.map((p) => p.id))
      setMsg(t('cat.saved')); onSaved()
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  const field = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px]'
  return (
    <section className="mt-8 rounded-xl border border-primary/40 bg-primary/5 p-5 grid gap-5">
      <p className="text-[17px] font-medium">{t('hub.admin')}</p>
      <div className="grid gap-2">
        <span className="text-[15px]">{t('hub.photo')}</span>
        <div className="flex flex-wrap gap-2">
          <input className={`${field} flex-1 min-w-[220px]`} value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://images.unsplash.com/…" />
          <label className="min-h-11 px-4 rounded-lg border border-line bg-card hover:bg-white text-[15px] inline-flex items-center cursor-pointer">{t('hub.upload')}<input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} /></label>
        </div>
      </div>
      <div className="grid gap-2">
        <span className="text-[15px]">{t('hub.blurb')}</span>
        {LANGS.map(({ code: l, label }) => (
          <textarea key={l} rows={2} className={field} value={blurb[l] || ''} placeholder={label} onChange={(e) => setBlurb({ ...blurb, [l]: e.target.value })} />
        ))}
      </div>
      {ingredientId ? (
        <div className="grid gap-2">
          <span className="text-[15px]">{t('hub.order')}</span>
          <ol className="card divide-y divide-line">
            {list.map((p, k) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-6 text-center font-medium tabular-nums">{k + 1}</span>
                <span className="flex-1 min-w-0 truncate text-[15px]">{pick(p.title)}</span>
                <button className="btn-outline px-2.5" aria-label="Up" onClick={() => move(k, -1)}><ArrowUpIcon /></button>
                <button className="btn-outline px-2.5" aria-label="Down" onClick={() => move(k, 1)}><ArrowDownIcon /></button>
                <button className="btn-outline px-2.5" aria-label="Remove" onClick={() => setList(list.filter((x) => x.id !== p.id))}><TrashIcon /></button>
              </li>
            ))}
            {!list.length && <li className="px-3 py-3 text-muted text-[15px]">{t('ingredient.none')}</li>}
          </ol>
          <input className={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('hub.search')} />
          {hits.length > 0 && (
            <ul className="card divide-y divide-line">
              {hits.map((p) => (
                <li key={p.id}><button type="button" className="w-full text-left px-3 py-2 hover:bg-white text-[15px]" onClick={() => { setList([...list, p]); setQ('') }}>+ {pick(p.title)}</button></li>
              ))}
            </ul>
          )}
        </div>
      ) : <p className="text-muted text-[15px]">{t('hub.noIngredient')}</p>}
      <div className="flex items-center gap-3">
        <button disabled={busy} onClick={save} className="min-h-11 px-5 rounded-lg bg-primary text-white text-[15px] disabled:opacity-50">{t('cat.save')}</button>
        {msg && <span className="text-[15px] text-muted">{msg}</span>}
      </div>
    </section>
  )
}

// 食材 / 用品页（排版 B）：圆形照片 + 路径 + 简介，下面是商品排行卡片，再下面是用到它的菜谱
export default function RankDetail() {
  const { slug } = useParams()
  const { t, pick, lang } = useI18n()
  const { isAdmin } = useAuth()
  const [tick, setTick] = useState(0)
  const [editing, setEditing] = useState(false)
  const d = useAsync(() => getRankNode(slug), [slug, tick])
  const node = d.data?.node
  const ing = useAsync(() => (node?.ingredient_id ? getIngredient(node.ingredient_id) : Promise.resolve(null)), [node?.ingredient_id, tick])
  const leaf = node && !d.data.children.length
  const recipes = useAsync(() => (leaf && node.domain === 'food' ? getRecipesUsingNames([node.name?.en, node.name?.zh, node.name?.ko]) : Promise.resolve([])), [node?.id])

  if (d.loading && !d.data) return <main className="max-w-5xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!node) return <main className="max-w-5xl mx-auto px-4 py-16"><p className="card p-6">{t('rank.notFound')}</p></main>
  const { path, children } = d.data
  const ranking = [...(ing.data?.ranking ?? [])].filter((r) => r.product.status !== 'draft' || isAdmin).sort((a, b) => a.position - b.position)
  // 照片：自己的照片 → 食材库的照片 → 用品类用第一名产品的图 → 像素图标
  const photo = node.image_url || ing.data?.ingredient?.image_url || (node.domain !== 'food' && ranking[0]?.product.cover_url) || null
  const blurb = pick(node.blurb) || ing.data?.ingredient?.description || ''
  const en = lang !== 'en' && node.name?.en
  const domainRoot = path[0]

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-14">
      <nav className="eyebrow flex flex-wrap gap-x-1.5" aria-label="breadcrumb">
        <Link to="/products" className="hover:underline">{t('list.products')}</Link>
        {path.map((p, k) => (
          <span key={p.id}> › {k === 0 ? <Link to={`/products/map/${p.domain}`} className="hover:underline">{pick(p.name)}</Link> : pick(p.name)}</span>
        ))}
      </nav>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8">
        <span className="w-32 h-32 sm:w-44 sm:h-44 shrink-0 rounded-full overflow-hidden bg-[#F3F2EF] border border-line grid place-items-center">
          {photo ? <img src={imgUrl(photo)} alt="" className="w-full h-full object-cover" /> : <Pixel icon={node.icon} size={72} />}
        </span>
        <div className="min-w-0">
          <h1 className="font-serif text-[40px] sm:text-[56px] leading-none">{pick(node.name)}</h1>
          {en && <p className="mt-2 text-muted text-lg">{en}</p>}
          {blurb && <p className="mt-4 text-[17px] leading-relaxed text-ink/80 max-w-2xl">{blurb}</p>}
          {isAdmin && <button onClick={() => setEditing((x) => !x)} className="mt-4 min-h-10 px-4 rounded-lg border border-primary/60 bg-card hover:bg-white text-[15px]">{editing ? t('ra.done') : t('hub.edit')}</button>}
        </div>
      </div>

      {editing && isAdmin && !ing.loading && (
        <AdminPanel key={node.id + tick} node={node} ingredientId={node.ingredient_id} ranking={ranking} onSaved={() => setTick((x) => x + 1)} />
      )}

      {children.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-3xl">{t('rank.inside')}</h2>
          <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {children.map((c) => (
              <li key={c.id}>
                <Link to={`/products/c/${c.slug}`} className="card flex items-center gap-3 px-4 py-3 hover:border-ink">
                  <Pixel icon={c.icon} size={32} />
                  <span className="min-w-0 leading-snug">
                    <span className="block font-medium truncate">{pick(c.name)}</span>
                    {lang !== 'en' && <span className="block text-sm text-muted truncate">{c.name?.en}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {leaf && (
        <>
          <section className="mt-12">
            <h2 className="font-serif text-3xl">{t('rank.products')}</h2>
            {ing.loading ? <p className="mt-6 text-muted">{t('common.loading')}</p>
              : ranking.length ? (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {ranking.map((r, k) => <RankCard key={r.product.id} product={r.product} n={k + 1} />)}
                </div>
              ) : <p className="mt-6 text-muted">{t('ingredient.none')}</p>}
          </section>
          {domainRoot?.domain === 'food' || node.domain === 'food' ? (
            <section className="mt-14">
              <h2 className="font-serif text-3xl">{t('rank.recipes')}</h2>
              {recipes.loading ? <p className="mt-6 text-muted">{t('common.loading')}</p>
                : recipes.data?.length ? (
                  <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                    {recipes.data.map((r) => <RecipeCard key={r.id} item={r} />)}
                  </div>
                ) : <p className="mt-6 text-muted">{t('rank.noRecipes')}</p>}
            </section>
          ) : null}
        </>
      )}
    </main>
  )
}
