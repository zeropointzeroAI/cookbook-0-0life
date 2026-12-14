import { useSearchParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listItems, listCategories } from '../lib/api.js'
import { Masonry } from '../components/Cards.jsx'

// 全部菜谱 / 全部产品：分类筛选 + 瀑布流
export default function Browse({ type }) {
  const { t, pick } = useI18n()
  const [params, setParams] = useSearchParams()
  const key = type === 'recipe' ? 'category' : 'list'
  const active = params.get(key) || ''
  const items = useAsync(() => listItems({ type, limit: 200 }), [type])
  const cats = useAsync(() => listCategories(type), [type])

  const all = items.data ?? []
  const used = (cats.data ?? []).filter((c) => all.some((i) => i.categories.some((x) => x.id === c.id)))
  const shown = active ? all.filter((i) => i.categories.some((c) => c.slug === active)) : all

  const chip = (slug, label) => (
    <button key={slug || 'all'} onClick={() => setParams(slug ? { [key]: slug } : {})} aria-pressed={active === slug}
      className={`min-h-11 px-4 rounded-full border text-[15px] whitespace-nowrap ${active === slug ? 'bg-ink text-white border-ink' : 'border-line bg-card hover:bg-white'}`}>
      {label}
    </button>
  )

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-10 sm:py-16">
      <h1 className="font-serif text-[44px] sm:text-[60px] leading-none tracking-[-0.01em]">{type === 'recipe' ? t('list.recipes') : t('list.products')}</h1>
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {chip('', t('list.all'))}
        {used.map((c) => chip(c.slug, pick(c.name)))}
      </div>
      <div className="mt-8">
        {items.loading ? <p className="text-muted">{t('common.loading')}</p>
          : items.error ? <p className="text-primary">{t('common.error')}{items.error.message}</p>
          : shown.length ? <Masonry items={shown} cols={type === 'recipe' ? 'columns-1 sm:columns-2 lg:columns-3' : 'columns-2 lg:columns-3 xl:columns-4'} />
          : <p className="text-muted">{t('list.empty')}</p>}
      </div>
    </main>
  )
}
