import { Link, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listRankings, imgUrl } from '../lib/api.js'
import { spriteURL } from '../lib/sprites.js'
import { RankingRow } from '../components/Ranking.jsx'
import { RecipeCard } from '../components/Cards.jsx'

// 主题榜里的一个食材：名次 + 圆形照片 + 名字 + 推荐理由，点进去是食材页
function TopicRow({ t, n }) {
  const { pick, lang } = useI18n()
  const node = t.node
  const en = lang !== 'en' && node.name?.en
  return (
    <li>
      <Link to={`/products/c/${node.slug}`} className="grid grid-cols-[2.25rem_4.5rem_minmax(0,1fr)] sm:grid-cols-[3rem_6rem_minmax(0,1fr)] gap-3 sm:gap-5 items-center px-4 sm:px-6 py-4 hover:bg-bg">
        <span className={`font-serif text-[28px] sm:text-[36px] leading-none ${n <= 3 ? 'text-primary' : 'text-muted'}`}>{n}</span>
        <span className="w-[4.5rem] h-[4.5rem] sm:w-24 sm:h-24 rounded-full overflow-hidden bg-[#F3F2EF] border border-line grid place-items-center">
          {node.image_url
            ? <img src={imgUrl(node.image_url)} alt="" loading="lazy" className="w-full h-full object-cover" />
            : <img src={spriteURL((node.icon || '').split(',')[0])} alt="" width={44} height={44} style={{ imageRendering: 'pixelated' }} />}
        </span>
        <span className="min-w-0">
          <span className="block font-serif text-[20px] sm:text-[26px] leading-tight">{pick(node.name)}</span>
          {en && <span className="block text-sm text-muted">{en}</span>}
          {pick(t.note) && <span className="block mt-1.5 text-[15px] sm:text-[16px] leading-relaxed text-ink/80">{pick(t.note)}</span>}
        </span>
      </Link>
    </li>
  )
}

// 一个主题榜（如「十大天然控糖替代品」）的完整名次：食材在上，产品在下
export default function ThemeRanking() {
  const { id } = useParams()
  const { t, pick } = useI18n()
  const d = useAsync(() => listRankings(), [])
  const r = (d.data ?? []).find((x) => x.id === id)
  const recipes = (r?.items ?? []).filter((x) => x.product.type === 'recipe')
  const products = (r?.items ?? []).filter((x) => x.product.type !== 'recipe')
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-14">
      <Link to="/products" className="text-muted text-lg hover:text-ink">← {t('list.products')}</Link>
      {d.loading ? <p className="mt-8 text-muted">{t('common.loading')}</p>
        : !r ? <p className="mt-8 card p-6">{t('rank.notFound')}</p>
        : (
          <>
            {r.topics?.length > 0 && (
              <>
                <p className="eyebrow mt-8">{t('rank.title')}</p>
                <h1 className="font-serif text-[36px] sm:text-[52px] leading-[1.05] mt-2">{pick(r.title)}</h1>
                {pick(r.blurb) && <p className="mt-4 text-[17px] text-muted max-w-3xl whitespace-pre-line">{pick(r.blurb)}</p>}
                <ol className="mt-8 card divide-y divide-line">
                  {r.topics.map((x, k) => <TopicRow key={x.node.id} t={x} n={k + 1} />)}
                </ol>
              </>
            )}
            {!r.topics?.length && recipes.length > 0 && (
              <>
                <h1 className="font-serif text-[36px] sm:text-[52px] leading-[1.05] mt-8">{pick(r.title)}</h1>
                {pick(r.blurb) && <p className="mt-4 text-[17px] text-muted max-w-3xl whitespace-pre-line">{pick(r.blurb)}</p>}
              </>
            )}
            {recipes.length > 0 && (
              <ol className="mt-8 grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                {recipes.map((x, k) => (
                  <li key={x.product.id} className="relative">
                    <span className="absolute -top-3 -left-2 z-10 min-w-9 h-9 px-2 rounded-full bg-primary text-white grid place-items-center font-medium tabular-nums">{k + 1}</span>
                    <RecipeCard item={x.product} />
                  </li>
                ))}
              </ol>
            )}
            {products.length > 0 && <div className="mt-10"><RankingRow ranking={{ ...r, items: products, max_items: 20 }} /></div>}
          </>
        )}
    </main>
  )
}
