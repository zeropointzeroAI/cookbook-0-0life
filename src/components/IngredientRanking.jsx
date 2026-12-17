import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { Price, Rating } from './Cards.jsx'

const per100 = (r) => (r.package_grams > 0 && r.product.product?.price > 0 ? (r.product.product.price * 100) / r.package_grams : null)
const noSugar = (item) => item.categories?.some((c) => c.slug === 'no-sugar')

// 一个食材的商品排行：可按推荐 / 每 100g 价格 / 销量排序
export default function IngredientRanking({ ranking }) {
  const { t, pick, lang } = useI18n()
  const [sort, setSort] = useState('recommended')
  const rows = [...(ranking ?? [])]
  if (sort === 'unit') rows.sort((a, b) => (per100(a) ?? Infinity) - (per100(b) ?? Infinity) || a.position - b.position)
  else if (sort === 'sales') rows.sort((a, b) => b.sales_count - a.sales_count || a.position - b.position)
  else rows.sort((a, b) => a.position - b.position)
  const loc = lang === 'zh' ? 'zh-CN' : lang
  const num = new Intl.NumberFormat(loc)
  const krw = new Intl.NumberFormat(loc, { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 })
  const tabs = [['recommended', t('ingredient.sortRecommended')], ['unit', t('ingredient.sortUnit')], ['sales', t('ingredient.sortSales')]]

  if (!rows.length) return <p className="mt-6 text-muted">{t('ingredient.none')}</p>
  return (
    <>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([k, label]) => (
          <button key={k} aria-pressed={sort === k} onClick={() => setSort(k)}
            className={`min-h-11 px-4 rounded-full border text-[15px] whitespace-nowrap ${sort === k ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{label}</button>
        ))}
      </div>
      <ol className="mt-6 card divide-y divide-line">
        {rows.map((r, k) => (
          <li key={r.product.id}>
            <Link to={`/products/${r.product.id}`} className="grid grid-cols-[2rem_4.5rem_minmax(0,1fr)] gap-4 items-center px-5 py-4 hover:bg-bg">
              <span className="font-serif text-2xl text-primary">{k + 1}</span>
              {r.product.cover_url ? <img src={imgUrl(r.product.cover_url)} alt="" className="w-[4.5rem] h-[4.5rem] rounded-md object-cover bg-white border border-line" /> : <span className="w-[4.5rem] h-[4.5rem] rounded-md bg-bg" />}
              <span className="min-w-0">
                {r.product.product?.brand && <span className="eyebrow block">{r.product.product.brand}</span>}
                <span className="block font-medium leading-snug line-clamp-2">{pick(r.product.title)}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted mt-1">
                  {noSugar(r.product) && <span className="text-primary font-medium">{t('rank.noSugar')}</span>}
                  <Price product={r.product.product} />
                  {per100(r) && <span>{krw.format(per100(r))} {t('ingredient.per100')}</span>}
                  {r.sales_count > 0 && <span>{t('ingredient.sold')} {num.format(r.sales_count)}</span>}
                  <Rating value={r.product.product?.rating} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </>
  )
}
