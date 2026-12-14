import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'

// P0：静态版首页 KV。P1 会换成可编辑、可轮播的 hero_slides。
export default function Home() {
  const { t } = useI18n()
  const hero = `${import.meta.env.BASE_URL}img/hero-quesadilla.jpg`
  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-8 sm:py-16">
      <section className="relative overflow-hidden rounded-2xl min-h-[460px] sm:min-h-[620px] flex items-center">
        <img src={hero} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
        <div className="relative px-6 sm:px-24 py-16 max-w-[980px] text-white">
          <p className="text-[13px] sm:text-[15px] tracking-[0.3em] uppercase text-white/85">{t('home.eyebrow')}</p>
          <h1 className="font-serif font-normal text-[48px] sm:text-[96px] leading-[1.02] tracking-[-0.02em] mt-5">{t('home.title')}</h1>
          <p className="mt-6 text-lg sm:text-[26px] leading-snug text-white/90 max-w-[820px]">{t('home.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/recipes/new" className="btn-primary min-h-14 px-7 text-lg">{t('home.add')}</Link>
            <Link to="/recipes" className="btn min-h-14 px-7 text-lg border border-white/70 text-white hover:bg-white/10">{t('home.browse')}</Link>
          </div>
        </div>
      </section>
      <p className="mt-10 card px-5 py-4 text-muted">{t('home.p0')}</p>
    </main>
  )
}
