import { Link, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getRankNode, getIngredient, getRecipesUsingNames } from '../lib/api.js'
import { spriteURL } from '../lib/sprites.js'
import { RecipeCard } from '../components/Cards.jsx'
import IngredientRanking from '../components/IngredientRanking.jsx'

const Pixel = ({ icon, size = 56 }) => icon
  ? <img src={spriteURL(icon.split(',')[0])} alt="" width={size} height={size} style={{ imageRendering: 'pixelated' }} />
  : null

// 排行榜分类详情页：商品排行 + 用到它的菜谱（有下一层时列出下一层）
export default function RankDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { t, pick, lang } = useI18n()
  const d = useAsync(() => getRankNode(slug), [slug])
  const node = d.data?.node
  const ing = useAsync(() => (node?.ingredient_id ? getIngredient(node.ingredient_id) : Promise.resolve(null)), [node?.ingredient_id])
  const recipes = useAsync(() => (node && !d.data.children.length ? getRecipesUsingNames([node.name?.en, node.name?.zh, node.name?.ko]) : Promise.resolve([])), [node?.id])
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/rankings'))

  if (d.loading) return <main className="max-w-5xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!node) return <main className="max-w-5xl mx-auto px-4 py-16"><p className="card p-6">{t('rank.notFound')}</p></main>
  const { path, children } = d.data
  const en = lang !== 'en' && node.name?.en

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-14">
      <button onClick={back} className="text-muted text-lg hover:text-ink">← {t('rank.back')}</button>
      <nav className="mt-6 eyebrow" aria-label="breadcrumb">
        <Link to="/rankings" className="hover:underline">{t('rank.title')}</Link>
        {path.map((p) => <span key={p.id}> › {pick(p.name)}</span>)}
      </nav>
      <div className="mt-4 flex items-center gap-5">
        <span className="w-20 h-20 shrink-0 rounded-full bg-[#F3F2EF] border-2 border-[#C9C4BC] grid place-items-center"><Pixel icon={node.icon} /></span>
        <div className="min-w-0">
          <h1 className="font-serif text-[40px] sm:text-[56px] leading-none">{pick(node.name)}</h1>
          {en && <p className="mt-2 text-muted text-lg">{en}</p>}
        </div>
      </div>

      {children.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-3xl">{t('rank.inside')}</h2>
          <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {children.map((c) => (
              <li key={c.id}>
                <Link to={`/rankings/${c.slug}`} className="card flex items-center gap-3 px-4 py-3 hover:border-ink">
                  <Pixel icon={c.icon} size={32} />
                  <span className="min-w-0 leading-snug">
                    <span className="block font-medium truncate">{pick(c.name)}</span>
                    {lang !== 'en' && <span className="block text-sm text-muted truncate">{c.name?.en}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!children.length && (
        <>
          <section className="mt-12">
            <h2 className="font-serif text-3xl">{t('rank.products')}</h2>
            {ing.loading ? <p className="mt-6 text-muted">{t('common.loading')}</p> : <IngredientRanking ranking={ing.data?.ranking} />}
          </section>
          <section className="mt-14">
            <h2 className="font-serif text-3xl">{t('rank.recipes')}</h2>
            {recipes.loading ? <p className="mt-6 text-muted">{t('common.loading')}</p>
              : recipes.data?.length ? (
                <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                  {recipes.data.map((r) => <RecipeCard key={r.id} item={r} />)}
                </div>
              ) : <p className="mt-6 text-muted">{t('rank.noRecipes')}</p>}
          </section>
        </>
      )}
    </main>
  )
}
