import { Link, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listRankings } from '../lib/api.js'
import { RankingRow } from '../components/Ranking.jsx'

// 一个主题榜（如「最营养」）的完整名次
export default function ThemeRanking() {
  const { id } = useParams()
  const { t } = useI18n()
  const d = useAsync(() => listRankings(), [])
  const r = (d.data ?? []).find((x) => x.id === id)
  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-8 sm:py-14">
      <Link to="/products" className="text-muted text-lg hover:text-ink">← {t('list.products')}</Link>
      <div className="mt-8">
        {d.loading ? <p className="text-muted">{t('common.loading')}</p>
          : r ? <RankingRow ranking={{ ...r, max_items: 20 }} />
          : <p className="card p-6">{t('rank.notFound')}</p>}
      </div>
    </main>
  )
}
