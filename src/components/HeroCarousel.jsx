import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { imgUrl } from '../lib/api.js'
import { ChevronLeft, ChevronRight, PencilIcon } from './Icons.jsx'

function Cta({ cta, primary }) {
  const { pick } = useI18n()
  const label = pick(cta?.label)
  if (!label) return null
  const cls = primary
    ? 'btn-primary min-h-14 px-7 text-lg'
    : 'btn min-h-14 px-7 text-lg border border-white/70 text-white hover:bg-white/10'
  const href = cta.href || '/'
  return /^https?:/.test(href)
    ? <a href={href} className={cls} target="_blank" rel="noreferrer">{label}</a>
    : <Link to={href} className={cls}>{label}</Link>
}

// 首页 KV：可编辑、可轮播。管理员在右上角能直接进入编辑。
export default function HeroCarousel({ slides }) {
  const { t, pick } = useI18n()
  const { isAdmin } = useAuth()
  const [i, setI] = useState(0)
  const paused = useRef(false)
  const n = slides.length
  const go = (d) => setI((x) => (x + d + n) % n)

  useEffect(() => {
    if (n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => { if (!paused.current) setI((x) => (x + 1) % n) }, 7000)
    return () => clearInterval(id)
  }, [n])

  if (!n) return null
  return (
    <section
      className="relative overflow-hidden rounded-2xl min-h-[480px] sm:min-h-[640px] bg-ink"
      aria-roledescription="carousel"
      onPointerEnter={() => { paused.current = true }}
      onPointerLeave={() => { paused.current = false }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }}
    >
      {slides.map((s, k) => (
        <div key={s.id} aria-hidden={k !== i} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`}
          className={`absolute inset-0 flex items-center transition-opacity duration-700 ${k === i ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          {s.image_url && <img src={imgUrl(s.image_url)} alt="" className="absolute inset-0 w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
          <div className="relative px-6 sm:px-24 py-16 max-w-[1040px] text-white">
            {pick(s.eyebrow) && <p className="text-[13px] sm:text-[15px] tracking-[0.3em] uppercase text-white/85">{pick(s.eyebrow)}</p>}
            <h1 className="font-serif font-normal text-[51px] sm:text-[101px] leading-[calc(1.02em+3px)] tracking-[-0.02em] mt-5">{pick(s.title)}</h1>
            {pick(s.subtitle) && <p className="mt-6 text-[16px] sm:text-[24px] leading-snug text-white/90 max-w-[820px]">{pick(s.subtitle)}</p>}
            {(s.primary_cta || s.secondary_cta) && (
              <div className="mt-8 flex flex-wrap gap-4">
                <Cta cta={s.primary_cta} primary />
                <Cta cta={s.secondary_cta} />
              </div>
            )}
          </div>
        </div>
      ))}

      {isAdmin && (
        <Link to="/admin#hero" className="btn-primary absolute top-5 right-5 z-10 min-h-11"><PencilIcon /> {t('admin.editHero')}</Link>
      )}
      {n > 1 && (
        <>
          <button aria-label="Previous" onClick={() => go(-1)} className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/85 text-ink grid place-items-center hover:bg-white"><ChevronLeft /></button>
          <button aria-label="Next" onClick={() => go(1)} className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/85 text-ink grid place-items-center hover:bg-white"><ChevronRight /></button>
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex gap-2">
            {slides.map((s, k) => (
              <button key={s.id} aria-label={`${k + 1}`} aria-current={k === i} onClick={() => setI(k)}
                className={`h-3 rounded-full transition-all ${k === i ? 'w-10 bg-primary' : 'w-3 bg-white/80'}`} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
