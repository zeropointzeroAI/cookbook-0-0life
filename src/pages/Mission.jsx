import { useEffect } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import ContactForm from '../components/ContactForm.jsx'

// Our Mission：使命、三条原则、「0糖0添加」的标准，最下面是「联系我们」
export default function Mission() {
  const { t } = useI18n()
  useEffect(() => { document.title = `${t('mission.nav')} · 0.0_Life` }, [t])

  const pillars = [1, 2, 3]
  const img = `${import.meta.env.BASE_URL}img/mission-kv.jpg`
  const head = (
    <>
      <p className="eyebrow">{t('mission.eyebrow')}</p>
      <h1 className="font-serif font-normal text-[51px] sm:text-[101px] leading-[calc(1.02em+3px)] tracking-[-0.02em] mt-4 whitespace-pre-line">{t('mission.title')}</h1>
      <p className="mt-6 sm:mt-8 text-ink/80 text-[18px] sm:text-[24px] leading-[1.75] max-w-3xl">
        {/* 说明文字：浅橙色底，像荧光笔划过（换行时每行都有底色） */}
        <span className="bg-[#FBE3D8] px-1.5 py-0.5 rounded-sm [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">{t('mission.lead')}</span>
      </p>
    </>
  )

  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-12 sm:py-20">
      {/* 使命 */}
      <section className="max-w-5xl">{head}</section>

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
        {/* 「 这个全角括号左边自带空白，往左挪半个字，让它和下面的文字左对齐 */}
        <h2 className="font-serif text-[24px] sm:text-[28px] leading-tight" style={t('mission.ruleTitle').startsWith('「') ? { marginLeft: '-0.5em' } : undefined}>{t('mission.ruleTitle')}</h2>
        <div className="mt-3 grid gap-3 text-[17px] leading-relaxed text-muted">
          {[1, 2, 3].map((n) => <p key={n}><b className="font-semibold text-ink">{t(`mission.r${n}k`)}</b>{t('mission.sep')}{t(`mission.r${n}`)}</p>)}
        </div>
      </section>

      {/* 联系我们：上面一条灰线和上半部分分开；图片做背景，表单卡片浮在上面 */}
      <hr className="mt-16 sm:mt-24 border-0 h-px bg-[#D9D3CA]" />
      <section id="contact" className="mt-12 sm:mt-16 scroll-mt-32 relative rounded-2xl overflow-hidden bg-cover bg-[70%_center] px-4 py-10 sm:px-12 sm:py-16" style={{ backgroundImage: `url(${img})` }}>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2]/90 via-[#FAF7F2]/60 to-[#FAF7F2]/10" />
        <div className="relative">
          <h2 className="font-serif text-[32px] sm:text-[44px] leading-none">{t('contact.title')}</h2>
          <p className="mt-4 mb-6 text-muted text-lg max-w-2xl">{t('contact.lead')}</p>
          <ContactForm />
        </div>
      </section>
    </main>
  )
}
