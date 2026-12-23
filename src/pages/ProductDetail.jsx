import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getItem, getRelatedRecipes, imgUrl } from '../lib/api.js'
import { Byline, Price, Rating, RecipeCard } from '../components/Cards.jsx'
import { ExternalIcon, PencilIcon } from '../components/Icons.jsx'
import { platformOf, PLATFORM_LABEL, DISCLOSURE_KO } from '../lib/ingredients.js'

export default function ProductDetail() {
  const { id } = useParams()
  const { t, pick } = useI18n()
  const { isAdmin } = useAuth()
  const item = useAsync(() => getItem(id), [id])
  const recipes = useAsync(() => getRelatedRecipes(id), [id])
  useEffect(() => { if (item.data) document.title = `${pick(item.data.title)} · 0.0_Cook` }, [item.data, pick])

  if (item.loading) return <main className="max-w-6xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!item.data) return <main className="max-w-6xl mx-auto px-4 py-16"><p className="card p-6">{t('product.notFound')}</p></main>

  const it = item.data
  const p = it.product ?? {}
  const specs = Object.entries(p.specs ?? {})
  const pf = platformOf(p.affiliate_url)
  return (
    <main className="max-w-[1400px] mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="flex items-center justify-between gap-4">
        <Link to="/products" className="text-muted text-lg">← {t('list.products')}</Link>
        {isAdmin && <Link to={`/products/${it.id}/edit`} className="btn-outline min-h-11 text-sm"><PencilIcon />{t('pe.edit')}</Link>}
      </div>
      <div className="mt-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
        <div className="card overflow-hidden bg-white">
          {it.cover_url
            ? <img src={imgUrl(it.cover_url)} alt="" className="w-full aspect-square object-contain" />
            : <div className="w-full aspect-square grid place-items-center font-serif text-7xl text-muted bg-bg">{(p.brand || '').slice(0, 2).toUpperCase()}</div>}
        </div>
        <div className="min-w-0">
          {p.brand && <p className="eyebrow">{p.brand}</p>}
          <h1 className="font-serif text-[36px] sm:text-[52px] leading-[1.08] mt-3">{pick(it.title)}</h1>
          <div className="mt-5 flex items-center gap-5 text-xl"><Price product={p} /><Rating value={p.rating} /></div>
          <div className="mt-5"><Byline item={it} /></div>
          {p.affiliate_url && (
            <>
              <a href={p.affiliate_url} target="_blank" rel="sponsored noopener noreferrer" className="btn-primary min-h-14 px-7 text-lg mt-8">
                {pf && pf !== 'other' ? `${t('product.buyOn')} ${PLATFORM_LABEL[pf]}` : t('product.buyGeneric')} <ExternalIcon />
              </a>
              <p className="mt-3 text-[13px] text-muted max-w-md">{t('product.affiliate')}</p>
              <p lang="ko" className="mt-1 text-[13px] text-muted max-w-md">{DISCLOSURE_KO[pf]}</p>
            </>
          )}
          {pick(it.summary) && <p className="mt-8 text-[17px] leading-relaxed whitespace-pre-line">{pick(it.summary)}</p>}
          {specs.length > 0 && (
            <section className="mt-10">
              <h2 className="eyebrow !text-muted">{t('product.specs')}</h2>
              <dl className="mt-3 card divide-y divide-line">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-4 px-5 py-3">
                    <dt className="text-muted">{k}</dt><dd className="m-0">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
      {recipes.data?.length > 0 && (
        <section className="mt-20">
          <h2 className="font-serif text-[34px] sm:text-[44px]">{t('product.usedIn')}</h2>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{recipes.data.map((r) => <RecipeCard key={r.id} item={r} />)}</div>
        </section>
      )}
    </main>
  )
}
