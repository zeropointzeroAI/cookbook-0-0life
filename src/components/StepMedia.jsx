import { useEffect, useRef, useState } from 'react'
import { uploadImage, imgUrl, imageFromClipboard } from '../lib/api.js'
import { fmtTime, parseTime, segmentEmbed } from '../lib/video.js'
import { TrashIcon } from './Icons.jsx'

const MAX_IMAGES = 3

// 每一步的图片：最多 3 张，上传前自动压缩；也可以截图后 Ctrl+V
export function StepImages({ images = [], onChange, userId, label }) {
  const [busy, setBusy] = useState(false)
  const ref = useRef(null)
  const add = async (files) => {
    const list = [...files].slice(0, MAX_IMAGES - images.length)
    if (!list.length) return
    setBusy(true)
    try {
      const urls = []
      for (const f of list) urls.push(await uploadImage(f, userId, 'recipes'))
      onChange([...images, ...urls].slice(0, MAX_IMAGES))
    } catch (e) { alert(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="flex flex-wrap items-center gap-2" onPaste={(e) => { const f = imageFromClipboard(e); if (f) { e.preventDefault(); add([f]) } }}>
      {images.map((u, k) => (
        <span key={u + k} className="relative">
          <img src={imgUrl(u)} alt="" className="w-20 h-20 rounded-lg object-cover border border-line" />
          <button type="button" aria-label="Delete" onClick={() => onChange(images.filter((_, j) => j !== k))}
            className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-card border border-line grid place-items-center text-muted hover:text-primary"><TrashIcon width={14} /></button>
        </span>
      ))}
      {images.length < MAX_IMAGES && (
        <button type="button" disabled={busy} onClick={() => ref.current?.click()}
          className="h-9 px-3 rounded-lg border border-dashed border-line bg-card hover:bg-white text-[13px] text-muted">
          {busy ? '…' : `🖼 ${label}（${images.length}/${MAX_IMAGES}）`}
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files || []); e.target.value = '' }} />
    </div>
  )
}

// 载入 YouTube 播放器接口（只载一次）
let ytReady
function loadYT() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!ytReady) {
    ytReady = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT) }
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s)
    })
  }
  return ytReady
}

// 视频片段：在同一个视频里给这一步标出开始 / 结束时间，可以试播
export function SegmentMarker({ videoId, start, end, onChange, t }) {
  const box = useRef(null)
  const player = useRef(null)
  const timer = useRef(null)
  const [s, setS] = useState(fmtTime(start))
  const [e, setE] = useState(fmtTime(end))
  useEffect(() => { setS(fmtTime(start)); setE(fmtTime(end)) }, [start, end])
  useEffect(() => {
    let alive = true
    loadYT().then((YT) => {
      if (!alive || !box.current) return
      player.current = new YT.Player(box.current, { videoId, playerVars: { rel: 0, playsinline: 1, start: start ?? 0 } })
    })
    return () => { alive = false; clearInterval(timer.current); try { player.current?.destroy() } catch { /* ignore */ } }
  }, [videoId]) // eslint-disable-line react-hooks/exhaustive-deps
  const now = () => Math.floor(player.current?.getCurrentTime?.() ?? 0)
  const commit = (ns, ne) => onChange(parseTime(ns), parseTime(ne))
  const markStart = () => { const v = fmtTime(now()); setS(v); commit(v, e) }
  const markEnd = () => { const v = fmtTime(now()); setE(v); commit(s, v) }
  const preview = () => {
    const a = parseTime(s), b = parseTime(e)
    if (a == null || !player.current?.seekTo) return
    player.current.seekTo(a, true); player.current.playVideo()
    clearInterval(timer.current)
    if (b != null) timer.current = setInterval(() => { if (now() >= b) { player.current.pauseVideo(); clearInterval(timer.current) } }, 300)
  }
  const btn = 'h-10 px-3 rounded-lg border border-line bg-white hover:bg-card text-[14px]'
  return (
    <div className="rounded-lg border border-line bg-bg p-3 grid gap-3">
      <div className="aspect-video w-full max-w-xl rounded-lg overflow-hidden bg-ink"><div ref={box} className="w-full h-full" /></div>
      <p className="text-[13px] text-muted">{t('step.markHint')}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={markStart}>⏵ {t('step.markStart')}</button>
        <input className="input !w-20 !min-h-10 text-center font-mono" value={s} placeholder="0:00" onChange={(x) => setS(x.target.value)} onBlur={() => commit(s, e)} aria-label={t('step.markStart')} />
        <span className="text-muted">→</span>
        <input className="input !w-20 !min-h-10 text-center font-mono" value={e} placeholder="0:30" onChange={(x) => setE(x.target.value)} onBlur={() => commit(s, e)} aria-label={t('step.markEnd')} />
        <button type="button" className={btn} onClick={markEnd}>{t('step.markEnd')} ⏹</button>
        <button type="button" className={`${btn} border-primary/60 text-primary`} onClick={preview}>▶ {t('step.preview')}</button>
        {(start != null || end != null) && <button type="button" className="h-10 px-2 text-[13px] text-muted underline" onClick={() => { setS(''); setE(''); onChange(null, null) }}>{t('step.clear')}</button>}
      </div>
    </div>
  )
}

// 菜谱页：这一步的视频片段（点了才载入）
export function StepSegment({ videoId, start, end, t }) {
  const [open, setOpen] = useState(false)
  if (!videoId || start == null) return null
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen((x) => !x)}
        className="h-10 px-4 rounded-full border border-primary/60 text-primary text-[15px] inline-flex items-center gap-2 hover:bg-white">
        {open ? '✕' : '▶'} {t('step.watch')} <span className="text-muted font-mono text-[13px]">{fmtTime(start)}{end != null ? `–${fmtTime(end)}` : ''}</span>
      </button>
      {open && (
        <div className="mt-3 aspect-video w-full max-w-2xl rounded-xl overflow-hidden bg-ink">
          <iframe src={segmentEmbed(videoId, start, end)} title="step video" className="w-full h-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      )}
    </div>
  )
}
