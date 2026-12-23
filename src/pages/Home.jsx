import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listHeroSlides, listItems, getSetting, listRankings } from '../lib/api.js'
import { RankingRow, TopicStrip } from '../components/Ranking.jsx'
import { isConfigured } from '../config.js'
import HeroCarousel from '../components/HeroCarousel.jsx'
import { ProductCard, Masonry } from '../components/Cards.jsx'

const LISTS = ['pantry', 'kitchenware', 'home-care']

// 没连上数据库时的兜底 KV
const FALLBACK = [{
  id: 'fallback', image_url: 'img/hero-quesadilla.jpg',
  eyebrow: { en: 'Cook with AI' }, title: { en: 'Keep your favorite recipes' },
  subtitle: { zh: '无论在书里还是网上看到的菜谱，都收在一个地方。', en: 'Whatever you find in books or online, let’s keep everything in one place.', ko: '책이나 온라인에서 찾은 레시피를 한곳에 모아두세요.' },
}]

const HERO_KEY = 'heroSlidesCache'
const readHeroCache = () => { try { return JSON.parse(localStorage.getItem(HERO_KEY)) || null } catch { return null } }
const writeHeroCache = (v) => { try { localStorage.setItem(HERO_KEY, JSON.stringify(v)) } catch { /* 无痕模式等写不进去，忽略 */ } }

const wrap = 'max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24'

export default function Home() {
  const { t, pick } = useI18n()
  const hero = useAsync(() => (isConfigured ? listHeroSlides() : Promise.resolve(FALLBACK)), [])
  const recipes = useAsync(() => (isConfigured ? listItems({ type: 'recipe' }) : Promise.resolve([])), [])
  const products = useAsync(() => (isConfigured ? listItems({ type: 'product' }) : Promise.resolve([])), [])
  const rankings = useAsync(() => (isConfigured ? listRankings() : Promise.resolve([])), [])
  // 首页只放最新添加的一个榜单（有内容的）
  const latestRanking = [...(rankings.data ?? [])].filter((r) => r.items.length || r.topics?.length)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.position - a.position)[0]
  const lists = useAsync(() => (isConfigured ? getSetting('product_lists') : Promise.resolve(null)), [])

  const allRecipes = recipes.data ?? []
  const top = allRecipes.filter((r) => r.featured).slice(0, 6)
  const topIds = new Set(top.map((r) => r.id))
  const allProducts = products.data ?? []
  const discover = [...allRecipes.filter((r) => !topIds.has(r.id)), ...allProducts]
  // 加载中：先用上次缓存的 KV；没有缓存就显示空白占位，不再先闪出兜底图片
  const cached = readHeroCache()
  if (hero.data?.length) writeHeroCache(hero.data)
  const slides = hero.data?.length ? hero.data : hero.loading ? cached : FALLBACK

  return (
    <main className="pb-24">
      <div className={`${wrap} pt-8 sm:pt-16`}>
        {slides?.length ? <HeroCarousel slides={slides} /> : <div aria-hidden="true" className="rounded-2xl min-h-[480px] sm:min-h-[640px] bg-line/60 animate-pulse" />}
      </div>

      {top.length > 0 && (
        <section className={`${wrap} mt-20 sm:mt-28`}>
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-[40px] sm:text-[52px] leading-none tracking-[-0.01em]">{t('home.top')}</h2>
            <Link to="/recipes" className="text-primary text-lg whitespace-nowrap">{t('home.all')}</Link>
          </div>
          <div className="mt-10"><Masonry items={top} /></div>
        </section>
      )}

      {latestRanking && (
        <section className={`${wrap} mt-20 sm:mt-28`}>
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-[40px] sm:text-[52px] leading-none tracking-[-0.01em]">{t('rank.title')}</h2>
            <Link to="/products" className="text-primary text-lg whitespace-nowrap">{t('rank.all')}</Link>
          </div>
          <div className="mt-10">{latestRanking.topics?.length ? <TopicStrip ranking={latestRanking} /> : <RankingRow ranking={latestRanking} />}</div>
        </section>
      )}

      {LISTS.map((slug) => {
        const items = allProducts.filter((p) => p.categories.some((c) => c.slug === slug))
        if (!items.length) return null
        const cat = items[0].categories.find((c) => c.slug === slug)
        return (
          <section key={slug} className={`${wrap} mt-20 sm:mt-24`}>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-[34px] sm:text-[44px] leading-none">{pick(cat?.name)}</h2>
                {lists.data?.[slug] && <p className="text-muted text-lg mt-3 whitespace-pre-line">{pick(lists.data[slug].blurb)}</p>}
              </div>
              <Link to={`/products?list=${slug}`} className="text-primary text-lg whitespace-nowrap">{t('home.seeList')}</Link>
            </div>
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {items.slice(0, 4).map((p) => <ProductCard key={p.id} item={p} />)}
            </div>
          </section>
        )
      })}

      {discover.length > 0 && (
        <section className={`${wrap} mt-20 sm:mt-24`}>
          <h2 className="font-serif text-[34px] sm:text-[44px] leading-none">{t('home.discover')}</h2>
          <div className="mt-8"><Masonry items={discover} cols="columns-2 lg:columns-3 xl:columns-4" /></div>
        </section>
      )}

      {!isConfigured && <p className={`${wrap} mt-10 text-muted`}>{t('setup.body')}</p>}
      {recipes.error && <p className={`${wrap} mt-10 text-primary`}>{t('common.error')}{recipes.error.message}</p>}
      {!recipes.loading && isConfigured && !allRecipes.length && !recipes.error && <p className={`${wrap} mt-16 card px-5 py-4 text-muted`}>{t('list.empty')}</p>}
    </main>
  )
}

