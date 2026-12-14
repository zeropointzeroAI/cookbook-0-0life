import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listRankings } from '../lib/api.js'
import { RankingRow } from '../components/Ranking.jsx'

// 排行榜页：顶部像目录一样按大品类分列罗列所有榜单，下面逐行展示
export default function Rankings() {
  const { t, pick } = useI18n()
  const d = useAsync(() => listRankings(), [])
  const rankings = (d.data ?? []).filter((r) => r.items.length)

  const groups = []
  for (const r of rankings) {
    const key = r.category?.id ?? 'other'
    let g = groups.find((x) => x.key === key)
    if (!g) groups.push(g = { key, name: r.category ? pick(r.category.name) : t('rank.other'), order: r.category?.sort_order ?? 99, list: [] })
    g.list.push(r)
  }
  groups.sort((a, b) => a.order - b.order)
  const jump = (id) => document.getElementById(`ranking-${id}`)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-10 sm:py-16">
      <header className="grid gap-y-8 gap-x-10 grid-cols-2 md:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))] pb-12 sm:pb-20 border-b border-line">
        <div className="col-span-2 md:col-span-1">
          <h1 className="font-serif text-[44px] sm:text-[60px] leading-none">{t('rank.title')}</h1>
          <p className="mt-4 text-muted text-lg max-w-sm">{t('rank.subtitle')}</p>
        </div>
        {groups.map((g) => (
          <nav key={g.key} aria-label={g.name} className="min-w-0">
            <p className="text-[17px] font-medium">{g.name}</p>
            <ul className="mt-2 grid gap-1 pl-4">
              {g.list.map((r) => (
                <li key={r.id}>
                  <button onClick={() => jump(r.id)} className="text-left text-[17px] leading-snug hover:text-primary">
                    {pick(r.title)} <span className="text-muted">({r.items.length})</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </header>

      {d.loading && <p className="mt-10 text-muted">{t('common.loading')}</p>}
      {!d.loading && !rankings.length && <p className="mt-10 text-muted">{t('list.empty')}</p>}
      <div className="mt-12 sm:mt-16 grid grid-cols-[minmax(0,1fr)] gap-16 sm:gap-20">
        {rankings.map((r) => <RankingRow key={r.id} ranking={r} />)}
      </div>
    </main>
  )
}
