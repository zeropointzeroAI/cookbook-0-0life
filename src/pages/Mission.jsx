import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listItems } from '../lib/api.js'
import { Masonry } from '../components/Cards.jsx'

// Our Mission：最上面是使命，下面先放「无糖无添加」的菜谱，再放其他菜谱
export default function Mission() {
  const { t } = useI18n()
  const recipes = useAsync(() => listItems({ type: 'recipe', limit: 200 }), [])
  useEffect(() => { document.title = `${t('mission.nav')} · 0.0_Life` }, [t])

  const all = recipes.data ?? []
  const clean = all.filter((r) => r.categories.some((c) => c.slug === 'no-sugar'))
  const rest = all.filter((r) => !clean.includes(r))
  const pillars = [1, 2, 3]

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-12 sm:py-20">
      {/* 使命 */}
      <section className="max-w-5xl">
        <p className="eyebrow">{t('mission.eyebrow')}</p>
        <h1 className="font-serif text-[44px] sm:text-[84px] leading-[1.02] tracking-[-0.02em] mt-4">{t('mission.title')}</h1>
        <p className="mt-6 sm:mt-8 text-muted text-xl sm:text-[26px] leading-snug max-w-3xl">{t('mission.lead')}</p>
      </section>

      {/* 三条原则：右上角只写数字 */}
      <section className="mt-14 sm:mt-20 grid sm:grid-cols-3 gap-x-8 gap-y-10 border-t border-line pt-6">
        {pillars.map((n) => (
          <div key={n} className="min-w-0">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-[28px] sm:text-[34px] leading-tight">{t(`mission.p${n}.title`)}</h2>
              <span className="text-[15px] sm:text-[17px] tabular-nums">{n}</span>
            </div>
            <p className="mt-3 text-[17px] leading-relaxed text-muted">{t(`mission.p${n}.body`)}</p>
          </div>
        ))}
      </section>

      {/* 「0糖0添加」的标准 */}
      <section className="mt-12 card p-6 sm:p-8 max-w-4xl">
        <h2 className="font-serif text-[24px] sm:text-[28px] leading-tight">{t('mission.ruleTitle')}</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-muted">{t('mission.rule')}</p>
      </section>

      {/* 无糖无添加推荐 */}
      <section className="mt-16 sm:mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-line">
          <h2 className="font-serif text-[32px] sm:text-[44px] leading-none">{t('mission.clean')}</h2>
          <span className="eyebrow">{t('mission.cleanNote')}</span>
        </div>
        <div className="mt-6">
          {recipes.loading ? <p className="text-muted">{t('common.loading')}</p>
            : clean.length ? <Masonry items={clean} />
            : <p className="card p-6 text-muted">{t('mission.cleanEmpty')}</p>}
        </div>
      </section>

      {rest.length > 0 && (
        <section className="mt-16 sm:mt-24">
          <div className="pb-4 border-b border-line flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-none">{t('mission.more')}</h2>
            <Link to="/recipes" className="text-muted">{t('mission.all')} →</Link>
          </div>
          <div className="mt-6"><Masonry items={rest} /></div>
        </section>
      )}
    </main>
  )
}
