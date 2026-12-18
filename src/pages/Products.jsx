import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listItems, listRankings, listDomains, getBookmarkCounts } from '../lib/api.js'
import { spriteURL } from '../lib/sprites.js'
import { Masonry } from '../components/Cards.jsx'

// 「英文小写 / 中文」：和泡泡图清单版一样的写法
export function listLabel(name, lang, pick) {
  const en = name?.en?.toLowerCase()
  const local = pick(name)
  return lang === 'en' || !en ? local : `${en} / ${local}`
}

function Bubble({ d }) {
  const { pick, lang, t } = useI18n()
  const icons = (d.icon || '').split(',').filter(Boolean).slice(0, 4)
  const inner = (
    <>
      <span className={`w-24 h-24 sm:w-40 sm:h-40 rounded-full bg-card border ${d.soon ? 'border-dashed border-[#C9C4BC]' : 'border-line group-hover:border-ink'} shadow-[0_18px_40px_-18px_rgba(32,25,20,.35)] grid place-items-center transition-colors`}>
        <span className={`grid ${icons.length > 1 ? 'grid-cols-2' : ''} gap-0.5`}>
          {icons.map((k) => <img key={k} src={spriteURL(k)} alt="" width={icons.length > 1 ? 30 : 48} height={icons.length > 1 ? 30 : 48} className="sm:w-9 sm:h-9" style={{ imageRendering: 'pixelated' }} />)}
        </span>
      </span>
      <span className="mt-3 block font-medium text-[17px] sm:text-[19px]">{pick(d.name)}</span>
      <span className="block text-sm text-muted">{d.soon ? t('hub.soon') : lang !== 'en' ? d.name?.en : ''}</span>
    </>
  )
  return d.soon
    ? <div className="text-center opacity-70">{inner}</div>
    : <Link to={`/products/map/${d.domain}`} className="group text-center">{inner}</Link>
}

// 全部产品：主题榜（文字清单）→ 三个大泡泡 → 产品瀑布流（最新 / 最多收藏 / 最低价格）
export default function Products() {
  const { t, pick, lang } = useI18n()
  const [sort, setSort] = useState('new')
  const rankings = useAsync(() => listRankings(), [])
  const domains = useAsync(() => listDomains(), [])
  const items = useAsync(async () => {
    const list = await listItems({ type: 'product', limit: 300 })
    const counts = await getBookmarkCounts(list.map((i) => i.id))
    return list.map((i) => ({ ...i, saves: counts.get(i.id) ?? 0 }))
  }, [])

  const all = [...(items.data ?? [])]
  const price = (i) => (Number(i.product?.price) > 0 ? Number(i.product.price) : Infinity)
  const time = (i) => new Date(i.created_at).getTime()
  if (sort === 'new') all.sort((a, b) => time(b) - time(a))
  if (sort === 'saves') all.sort((a, b) => b.saves - a.saves || time(b) - time(a))
  if (sort === 'price') all.sort((a, b) => price(a) - price(b) || time(b) - time(a))
  const tabs = [['new', t('hub.sortNew')], ['saves', t('hub.sortSaves')], ['price', t('hub.sortPrice')]]
  const ranks = (rankings.data ?? []).filter((r) => r.items.length || r.topics?.length)

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-10 sm:py-16">
      <h1 className="font-serif text-[44px] sm:text-[60px] leading-none tracking-[-0.01em]">{t('list.products')}</h1>

      {ranks.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-center text-[32px] sm:text-[48px] leading-none">{t('rank.title')}</h2>
          <p className="mt-3 text-center italic text-muted text-[15px]">{t('hub.rankSub')}</p>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-line">
            {ranks.map((r) => {
              const rows = r.topics?.length
                ? r.topics.map((x) => ({ key: x.node.id, to: `/products/c/${x.node.slug}`, label: pick(x.node.name) }))
                : r.items.map((x) => ({ key: x.product.id, to: `/products/${x.product.id}`, label: pick(x.product.title) }))
              return (
                <div key={r.id} className="border-r border-b border-line px-5 sm:px-6 pt-5 pb-6">
                  <Link to={`/products/top/${r.id}`} className="block font-medium text-[16px] sm:text-[17px] leading-snug hover:text-primary">{pick(r.title)} →</Link>
                  <ol className="mt-3 text-[15px] leading-[1.9]">
                    {rows.map((x, k) => (
                      <li key={x.key} className="flex gap-2 min-w-0">
                        <span className="w-5 shrink-0 text-right text-muted tabular-nums">{k + 1}</span>
                        <Link to={x.to} className="truncate hover:text-primary">{x.label}</Link>
                      </li>
                    ))}
                  </ol>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {(domains.data ?? []).length > 0 && (
        <section className="mt-12 flex justify-center gap-4 sm:gap-16">
          {domains.data.map((d) => <Bubble key={d.id} d={d} />)}
        </section>
      )}

      <section className="mt-14">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {tabs.map(([k, label]) => (
            <button key={k} aria-pressed={sort === k} onClick={() => setSort(k)}
              className={`min-h-11 px-4 rounded-full border text-[15px] whitespace-nowrap ${sort === k ? 'bg-ink text-white border-ink' : 'border-line bg-card hover:bg-white'}`}>{label}</button>
          ))}
        </div>
        <div className="mt-6">
          {items.loading && !items.data ? <p className="text-muted">{t('common.loading')}</p>
            : items.error ? <p className="text-primary">{t('common.error')}{items.error.message}</p>
            : all.length ? <Masonry items={all} cols="columns-2 lg:columns-3 xl:columns-4" />
            : <p className="text-muted">{t('list.empty')}</p>}
        </div>
      </section>
    </main>
  )
}
