import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getItem, getLinkedProducts, getMyBookmark, setBookmark, getRatings, rate, imgUrl } from '../lib/api.js'
import IngredientList, { enFirst } from '../components/IngredientList.jsx'
import PrintSheet, { printSheet, saveSheetPdf } from '../components/PrintSheet.jsx'
import MediaGallery, { mediaSlides } from '../components/MediaGallery.jsx'
import { TagChips, RelatedProducts, Comments, RelatedRecipes } from '../components/RecipeExtras.jsx'
import { Byline, CategoryLabel, Meta, Price, Rating } from '../components/Cards.jsx'
import { PrinterIcon, DownloadIcon, PencilIcon, BookmarkIcon, StarIcon, MinusIcon, PlusIcon } from '../components/Icons.jsx'
import { StepSegment } from '../components/StepMedia.jsx'
import ShareButton from '../components/ShareButton.jsx'
import { AddToPlan } from './CookPlan.jsx'
import UserChip from '../components/UserChip.jsx'
import { youtubeId } from '../lib/video.js'
import { useAllergy, loadSwaps, planSwaps, swapStep, allergenName } from '../lib/allergy.js'
import { loadIngredientIndex } from '../lib/ingredients.js'
import { scaleStep } from '../lib/scale.js'

function Stars({ itemId }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const r = useAsync(() => getRatings(itemId, user?.id), [itemId, user?.id])
  const [hover, setHover] = useState(0)
  const mine = r.data?.mine ?? 0
  const shown = hover || mine || Math.round(r.data?.avg ?? 0)
  const click = async (n) => { if (!user) return; await rate(itemId, n); r.reload() }
  return (
    <div className="flex items-center gap-4">
      <div className="flex" onPointerLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={mine === n} aria-label={`${n}`} disabled={!user}
            onPointerEnter={() => user && setHover(n)} onClick={() => click(n)}
            className="w-10 h-10 grid place-items-center text-primary disabled:cursor-default">
            <StarIcon filled={n <= shown} width={26} height={26} />
          </button>
        ))}
      </div>
      <span className="text-muted">
        {r.data?.count ? `${r.data.avg.toFixed(1)} · ${r.data.count} ${t('recipe.ratings')}` : t('recipe.noRatings')}
      </span>
    </div>
  )
}

function BookmarkButton({ itemId }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const b = useAsync(() => getMyBookmark(itemId, user?.id), [itemId, user?.id])
  const on = Boolean(b.data)
  if (!user) return <Link to="/login" className="icon-btn" aria-label={t('recipe.bookmark')} data-tip={t('recipe.bookmark')}><BookmarkIcon /></Link>
  return (
    <button className={`icon-btn ${on ? 'is-on' : ''}`} aria-pressed={on} aria-label={on ? t('recipe.bookmarked') : t('recipe.bookmark')} data-tip={on ? t('recipe.bookmarked') : t('recipe.bookmark')}
      onClick={async () => { await setBookmark(itemId, !on); b.reload() }}>
      <BookmarkIcon />
    </button>
  )
}

function MiniProduct({ link }) {
  const { pick } = useI18n()
  const p = link.product
  return (
    <Link to={`/products/${p.id}`} className="flex gap-4 items-center p-3 rounded-lg hover:bg-bg">
      {p.cover_url
        ? <img src={imgUrl(p.cover_url)} alt="" className="w-16 h-16 rounded-md object-cover bg-white border border-line" loading="lazy" />
        : <span className="w-16 h-16 rounded-md bg-bg grid place-items-center font-serif text-muted">{(p.product?.brand || '').slice(0, 2)}</span>}
      <span className="min-w-0 flex-1">
        {p.product?.brand && <span className="eyebrow block">{p.product.brand}</span>}
        <span className="block font-medium leading-snug line-clamp-2">{pick(p.title)}</span>
        <span className="flex gap-3 text-sm mt-1"><Price product={p.product} /><Rating value={p.product?.rating} />{link.note && <span className="text-primary">{link.note}</span>}</span>
      </span>
    </Link>
  )
}

export default function RecipeDetail() {
  const { id } = useParams()
  const { t, pick, lang } = useI18n()
  const { session, isAdmin } = useAuth()
  const item = useAsync(() => getItem(id), [id])
  const links = useAsync(() => getLinkedProducts(id), [id])
  const r = item.data?.recipe
  const lines = useMemo(() => (Array.isArray(r?.ingredients) ? r.ingredients.filter(Boolean) : []), [r])
  const [servings, setServings] = useState(null)
  const [ingProducts, setIngProducts] = useState([])
  const sheetRef = useRef(null)
  const [pdfBusy, setPdfBusy] = useState(false)
  // 过敏替换：按设置算出每行要不要换；「我的版本 / 原版」可以切换
  const allergy = useAllergy()
  const idx = useAsync(() => loadIngredientIndex(), [])
  const swaps = useAsync(() => loadSwaps(), [])
  const plan = useMemo(() => planSwaps(lines, idx.data, swaps.data, allergy.allergies), [lines, idx.data, swaps.data, allergy.allergies])
  const [mineSel, setMineSel] = useState(null)
  const mine = mineSel ?? allergy.autoSwap
  const swapById = useMemo(() => new Map(plan.filter((h) => h?.swap).map((h) => [h.id, h.swap])), [plan])
  async function savePdf() {
    if (!sheetRef.current || !item.data) return
    setPdfBusy(true)
    try { await saveSheetPdf(sheetRef.current, `${(pick(item.data.title) || 'recipe').replace(/[^\p{L}\p{N} _-]/gu, '').trim()}.pdf`) }
    catch (e) { window.alert(e.message) }
    setPdfBusy(false)
  }
  useEffect(() => { if (r?.servings) setServings(r.servings) }, [r?.servings])

  useEffect(() => { if (item.data) document.title = `${enFirst(item.data.title, lang).filter(Boolean).join(' | ')} · 0.0_Cook` }, [item.data, pick, lang])

  if (item.loading) return <main className="max-w-6xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!item.data) return <main className="max-w-6xl mx-auto px-4 py-16"><p className="card p-6">{t('recipe.notFound')}</p></main>

  const it = item.data
  const isMine = !!session && it.author?.id === session.user.id
  const canEdit = !!session && (isAdmin || isMine)
  const shareUrl = `${location.origin}${import.meta.env.BASE_URL}s/${it.id}/`
  const base = r?.servings || 1
  const factor = servings ? servings / base : 1
  const rawSteps = Array.isArray(r?.steps) ? r.steps : []
  const stepVideoId = (Array.isArray(r?.media) ? r.media : []).map((m) => (m.type === 'video' ? youtubeId(m.url) : null)).find(Boolean) || null
  const steps = Array.isArray(r?.steps) ? r.steps.map((s) => (typeof s === 'string' ? [s, ''] : enFirst(s?.text, lang))) : []
  const prodLinks = links.data ?? []
  const byRole = (role) => prodLinks.filter((l) => l.role === role)

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-8 sm:py-14 recipe-page">
      <PrintSheet ref={sheetRef} item={it} recipe={r} lines={lines} steps={steps} factor={factor} servings={servings || r?.servings} plan={plan} mine={mine} index={idx.data} swapById={swapById} />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,620px)] lg:grid-rows-[auto_1fr] gap-x-10 lg:gap-x-12 2xl:gap-x-16 gap-y-10 lg:gap-y-0 items-start">
        {/* 左：图、标题、做法 */}
        <article className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="flex flex-wrap gap-3 no-print">
            <button className="btn-outline" onClick={() => sheetRef.current && printSheet(sheetRef.current)}><PrinterIcon /> {t('recipe.print')}</button>
            <button className="btn-outline" disabled={pdfBusy} onClick={savePdf}><DownloadIcon /> {pdfBusy ? t('common.loading') : t('recipe.savePdf')}</button>
            {canEdit && !isMine && <Link className="btn-outline" to={`/recipes/${it.id}/edit`}><PencilIcon /> {t('recipe.edit')}</Link>}
            {r?.pdf_url && <a className="btn-outline" href={imgUrl(r.pdf_url)} target="_blank" rel="noreferrer"><DownloadIcon /> {t('recipe.original')}</a>}
          </div>
          <Link to="/recipes" className="inline-block mt-8 text-muted text-lg no-print">{t('recipe.back')}</Link>
          <MediaGallery slides={mediaSlides(it.cover_url, r?.media)} className="mt-8" />
          <div className="mt-10"><CategoryLabel item={it} /></div>
          <h1 className="font-serif text-[44px] sm:text-[64px] 2xl:text-[72px] leading-[1.04] tracking-[-0.02em] mt-3">{enFirst(it.title, lang).filter(Boolean).join(' | ')}</h1>
          {pick(it.summary) && <p className="mt-5 text-muted text-xl sm:text-[26px] leading-snug">{pick(it.summary)}</p>}
          <div className="mt-6">{it.author ? <UserChip user={it.author} /> : <Byline item={it} />}</div>
          <div className="mt-8 py-5 border-y border-line flex flex-wrap items-center justify-between gap-4 no-print">
            <Stars itemId={it.id} />
            <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
              {isMine
                ? <Link className="btn-outline" to={`/recipes/${it.id}/edit`}><PencilIcon /> {t('recipe.edit')}</Link>
                : <BookmarkButton itemId={it.id} />}
              <AddToPlan item={it} />
              <ShareButton icon url={shareUrl} title={pick(it.title)} text={pick(it.summary)} />
            </div>
          </div>
          <div className="mt-6"><Meta recipe={r} /></div>
          <TagChips tags={it.tags} className="mt-5" />

        </article>

        {/* 右：份量、食材、推荐商品（桌面端吸附） */}
        <aside className="lg:sticky lg:top-[124px] min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <h2 className="font-serif text-[30px] sm:text-[38px] leading-tight">{t('recipe.needs')}</h2>
          {r?.servings && (
            <div className="mt-8 pb-6 border-b border-line flex items-center justify-between gap-4 no-print">
              <span className="text-lg">{t('recipe.servings')}</span>
              <div className="flex items-center gap-3">
                <button className="btn-outline w-14 px-0" aria-label="−" onClick={() => setServings((s) => Math.max(1, (s || base) - 1))}><MinusIcon /></button>
                <span className="w-28 text-center card min-h-11 grid place-items-center text-lg" aria-live="polite">{servings}</span>
                <button className="btn-outline w-14 px-0" aria-label="+" onClick={() => setServings((s) => (s || base) + 1)}><PlusIcon /></button>
              </div>
            </div>
          )}

          {plan.some(Boolean) && (() => {
            const nSwap = plan.filter((h) => h?.swap).length
            const none = [...new Set(plan.filter((h) => h && !h.swap).flatMap((h) => h.allergens))].map((a) => allergenName(a, lang)).join('、')
            return (
              <div className="mt-8 rounded-2xl bg-primary/[0.06] border border-primary/20 p-4 grid gap-3 no-print">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div role="group" aria-label={t('alg.mine')} className="inline-flex rounded-full border border-line bg-card p-0.5 text-[14px]">
                    {[[false, t('alg.orig')], [true, t('alg.mine')]].map(([v, label]) => (
                      <button key={label} type="button" aria-pressed={mine === v} onClick={() => setMineSel(v)}
                        className={`min-h-9 px-4 rounded-full ${mine === v ? 'bg-primary text-white' : 'text-muted hover:text-ink'}`}>{label}</button>
                    ))}
                  </div>
                  <Link to="/settings#allergy" className="text-[13px] text-muted underline underline-offset-4">{t('alg.settings')}</Link>
                </div>
                {mine && nSwap > 0 && <p className="text-[14px] text-primary">{t('alg.banner').replace('{n}', String(nSwap))}</p>}
                {none && <p className="text-[14px] text-primary">⚠ {t('alg.bannerNone').replace('{a}', none)}</p>}
              </div>
            )
          })()}

          {lines.length > 0 && (
            <section className="mt-8">
              {!lines[0]?.group && <h3 className="eyebrow !text-muted mb-4">{t('recipe.ingredientList')}</h3>}
              <div><IngredientList lines={lines} factor={factor} onProducts={setIngProducts} plan={plan} mine={mine} /></div>
            </section>
          )}

          {['kitchenware'].map((role) => byRole(role).length > 0 && (
            <section key={role} className="mt-10">
              <h3 className="eyebrow !text-muted pb-3 border-b border-line">{t(role === 'ingredient' ? 'recipe.ingredients' : 'recipe.kitchenware')}</h3>
              <div className="mt-2 grid">{byRole(role).map((l) => <MiniProduct key={l.product.id} link={l} />)}</div>
            </section>
          ))}
        </aside>
        {steps.length > 0 && (
          <section className="mt-4 lg:mt-14 min-w-0 lg:col-start-1 lg:row-start-2">
            <h2 className="font-serif text-[36px] sm:text-[44px]">{t('recipe.method')}</h2>
            <ol className="mt-8 grid gap-8">
              {steps.map((s, k) => (
                <li key={k} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
                  <span className="font-serif text-[34px] leading-none text-primary">{k + 1}</span>
                  <div className="min-w-0">
                    <p className="text-[19px] sm:text-[21px] leading-relaxed whitespace-pre-line">{s.filter(Boolean).map((x, j) => {
                      // 先换过敏食材（我的版本），再按人数换算步骤里的份量
                      const clean = x.replace(/\u200b/g, '')
                      const parts = mine && swapById.size ? swapStep(clean, idx.data, swapById) : [{ text: clean }]
                      return <span key={j}>{j > 0 && ' | '}{parts.map((p, q) => p.swapped
                        ? <mark key={q} title={p.was} className="bg-transparent text-primary border-b border-dashed border-primary">{p.text}</mark>
                        : scaleStep(p.text, factor).map((z, w) => z.scaled
                          ? <span key={`${q}-${w}`} className="text-primary font-medium">{z.text}</span>
                          : <span key={`${q}-${w}`}>{z.text}</span>))}</span>
                    })}</p>
                    {rawSteps[k]?.images?.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-3xl">
                        {rawSteps[k].images.map((u) => <img key={u} src={imgUrl(u)} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover rounded-xl border border-line" />)}
                      </div>
                    )}
                    <div className="no-print"><StepSegment videoId={stepVideoId} start={rawSteps[k]?.start ?? null} end={rawSteps[k]?.end ?? null} t={t} /></div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      <div className="no-print">
        <RelatedProducts products={[...ingProducts, ...prodLinks.map((l) => l.product)]} />
        <Comments itemId={it.id} />
        <RelatedRecipes item={it} />
      </div>
    </main>
  )
}
