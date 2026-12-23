import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { spriteURL } from '../lib/sprites.js'
import { Price } from './Cards.jsx'

// 排行榜的一格：图片右上方只写数字 1 ~ 8
function RankTile({ entry, n }) {
  const { pick } = useI18n()
  const p = entry.product
  return (
    <Link to={p.type === 'recipe' ? `/recipes/${p.id}` : `/products/${p.id}`} className="group block min-w-0">
      <div className="flex justify-end pb-1.5 sm:pb-2">
        <span className="text-[14px] sm:text-[17px] leading-none tabular-nums">{n}</span>
      </div>
      <div className="relative aspect-square overflow-hidden rounded-lg bg-white border border-line">
        {p.cover_url
          ? <img src={imgUrl(p.cover_url)} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          : <span className="absolute inset-0 grid place-items-center font-serif text-3xl text-muted bg-bg">{(p.product?.brand || pick(p.title)).slice(0, 2).toUpperCase()}</span>}
      </div>
      <div className="pt-2 sm:pt-3 grid gap-0.5 sm:gap-1 min-w-0">
        {p.product?.brand && <span className="eyebrow !text-[11px] sm:!text-[13px] truncate">{p.product.brand}</span>}
        <span className="leading-snug line-clamp-2 text-[13px] sm:text-[15px]">{pick(p.title)}</span>
        <span className="text-[13px] sm:text-[15px]"><Price product={p.product} /></span>
        {pick(entry.note) && <span className="text-[13px] text-muted line-clamp-2">{pick(entry.note)}</span>}
      </div>
    </Link>
  )
}

// 一行 = 一个榜单。电脑上一行排满，手机上左右滑。
export function RankingRow({ ranking }) {
  const { pick } = useI18n()
  const items = ranking.items.slice(0, ranking.max_items || 8)
  if (!items.length) return null
  return (
    <section id={`ranking-${ranking.id}`} className="scroll-mt-32 min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pb-4 border-b border-line">
        <h3 className="font-serif text-[30px] sm:text-[38px] leading-none">{pick(ranking.title)}</h3>
        {ranking.category && <span className="eyebrow">{pick(ranking.category.name)}</span>}
        {ranking.is_hidden && <span className="text-sm text-muted">· hidden</span>}
        {pick(ranking.blurb) && <p className="w-full text-muted mt-1 whitespace-pre-line">{pick(ranking.blurb)}</p>}
      </div>
      <div className="mt-5 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-x-3 gap-y-6 sm:gap-4">
        {items.map((e, k) => <RankTile key={e.product.id} entry={e} n={k + 1} />)}
      </div>
    </section>
  )
}

// 首页：最新的一个主题榜，食材用圆形照片一排展示（电脑一行 10 个，手机左右滑）
export function TopicStrip({ ranking }) {
  const { pick } = useI18n()
  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-4 border-b border-line">
        <Link to={`/products/top/${ranking.id}`} className="font-serif text-[30px] sm:text-[38px] leading-none hover:text-primary">{pick(ranking.title)}</Link>
        {pick(ranking.blurb) && <p className="w-full text-muted mt-1 whitespace-pre-line">{pick(ranking.blurb)}</p>}
      </div>
      <ol className="mt-6 flex gap-4 sm:gap-5 overflow-x-auto pb-2 lg:grid lg:grid-cols-10 lg:overflow-visible">
        {ranking.topics.slice(0, 10).map((t, k) => (
          <li key={t.node.id} className="shrink-0 w-24 sm:w-28 lg:w-auto">
            <Link to={`/products/c/${t.node.slug}`} className="group block text-center">
              <span className="relative block aspect-square rounded-full overflow-hidden bg-[#F3F2EF] border border-line">
                {t.node.image_url
                  ? <img src={imgUrl(t.node.image_url)} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
                  : <img src={spriteURL((t.node.icon || '').split(',')[0])} alt="" className="absolute inset-0 m-auto w-1/2 h-1/2" style={{ imageRendering: 'pixelated' }} />}
              </span>
              <span className="mt-2 block text-[13px] text-muted tabular-nums">{k + 1}</span>
              <span className="block text-[14px] sm:text-[15px] leading-snug group-hover:text-primary">{pick(t.node.name)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
