import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { parseVideo } from '../lib/video.js'
import { ChevronLeft, ChevronRight } from './Icons.jsx'

// 菜谱页的图片 / 视频轮播：封面 + 其他图片 + 视频；左右箭头、手机左右滑、下方缩略图
export function mediaSlides(coverUrl, media) {
  const list = [...(coverUrl ? [{ type: 'image', url: coverUrl }] : []), ...(Array.isArray(media) ? media : [])]
  return list.map((m) => (m.type === 'video' ? { ...m, video: parseVideo(m.url) } : m)).filter((m) => m.type === 'image' ? m.url : m.video)
}

const PlayBadge = ({ big }) => (
  <span className={`absolute inset-0 grid place-items-center pointer-events-none`}>
    <span className={`${big ? 'w-20 h-20' : 'w-8 h-8'} rounded-full bg-black/55 grid place-items-center`}>
      <svg viewBox="0 0 24 24" className={big ? 'w-9 h-9' : 'w-4 h-4'} fill="white"><path d="M8 5v14l11-7z" /></svg>
    </span>
  </span>
)

function VideoSlide({ v, active }) {
  const { t } = useI18n()
  const [play, setPlay] = useState(false)
  useEffect(() => { if (!active) setPlay(false) }, [active]) // 切走时停止播放
  if (v.kind === 'link') {
    return (
      <a href={v.url} target="_blank" rel="noreferrer" className="absolute inset-0 grid place-items-center bg-ink text-white text-center p-6">
        <span><PlayBadge big /><span className="block mt-28 text-lg underline">{t('media.openVideo')}</span></span>
      </a>
    )
  }
  if (v.kind === 'file') return <video src={v.url} controls playsInline preload="metadata" className="absolute inset-0 w-full h-full bg-black object-contain" />
  if (!play) {
    return (
      <button type="button" onClick={() => setPlay(true)} className="absolute inset-0 bg-ink" aria-label={t('media.play')}>
        {v.thumb && <img src={v.thumb} alt="" className="w-full h-full object-cover opacity-90" />}
        <PlayBadge big />
      </button>
    )
  }
  return <iframe src={`${v.embed}${v.kind === 'youtube' ? '&autoplay=1' : ''}`} title="video" className="absolute inset-0 w-full h-full bg-black" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
}

export default function MediaGallery({ slides, className = '' }) {
  const [i, setI] = useState(0)
  const touchX = useRef(0)
  const n = slides.length
  useEffect(() => { if (i >= n) setI(0) }, [n, i])
  if (!n) return null
  const go = (d) => setI((x) => (x + d + n) % n)
  const arrow = 'absolute top-1/2 -translate-y-1/2 z-10 p-1 sm:p-2 text-white/85 hover:text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]'
  return (
    <div className={className}>
      <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-ink"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}>
        {slides.map((s, k) => (
          <div key={k} className={`absolute inset-0 transition-opacity duration-300 ${k === i ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} aria-hidden={k !== i}>
            {s.type === 'image'
              ? <img src={imgUrl(s.url)} alt="" className="w-full h-full object-cover" loading={k ? 'lazy' : 'eager'} />
              : <VideoSlide v={s.video} active={k === i} />}
          </div>
        ))}
        {n > 1 && <>
          <button type="button" aria-label="Previous" onClick={() => go(-1)} className={`${arrow} left-0 sm:left-1`}><ChevronLeft className="w-7 h-7 sm:w-10 sm:h-10" strokeWidth={1.5} /></button>
          <button type="button" aria-label="Next" onClick={() => go(1)} className={`${arrow} right-0 sm:right-1`}><ChevronRight className="w-7 h-7 sm:w-10 sm:h-10" strokeWidth={1.5} /></button>
        </>}
      </div>
      {n > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {slides.map((s, k) => {
            const thumb = s.type === 'image' ? imgUrl(s.url) : s.video.thumb
            return (
              <button key={k} type="button" onClick={() => setI(k)} aria-label={`${k + 1}`} aria-current={k === i}
                className={`relative shrink-0 w-20 sm:w-24 aspect-[16/9] rounded-md overflow-hidden bg-ink ${k === i ? 'ring-2 ring-primary ring-offset-2 ring-offset-bg' : 'opacity-70 hover:opacity-100'}`}>
                {thumb && <img src={thumb} alt="" className="w-full h-full object-cover" loading="lazy" />}
                {s.type === 'video' && <PlayBadge />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
