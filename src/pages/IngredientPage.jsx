import { Navigate, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getIngredient, getNodeSlugForIngredient } from '../lib/api.js'
import IngredientRanking from '../components/IngredientRanking.jsx'

// 食材页：这个食材的推荐商品，可按推荐 / 每 100g 价格 / 销量排序
export default function IngredientPage() {
  const { id } = useParams()
  const { t, pick } = useI18n()
  const slug = useAsync(() => getNodeSlugForIngredient(id).catch(() => null), [id])
  const d = useAsync(() => getIngredient(id), [id])
  if (slug.data) return <Navigate to={`/products/c/${slug.data}`} replace />
  if (d.loading || slug.loading) return <main className="max-w-5xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  const ing = d.data?.ingredient
  if (!ing) return <main className="max-w-5xl mx-auto px-4 py-16"><p className="card p-6">{t('list.empty')}</p></main>
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      {ing.group && <p className="eyebrow">{pick(ing.group.name)}</p>}
      <h1 className="font-serif text-[44px] sm:text-[60px] leading-none mt-3">{pick(ing.name) || ing.name_key}</h1>
      {ing.description && <p className="mt-5 text-muted text-lg">{ing.description}</p>}
      <h2 className="font-serif text-3xl mt-14">{t('ingredient.ranking')}</h2>
      <IngredientRanking ranking={d.data.ranking} />
    </main>
  )
}
