import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

// 上传前先裁切：弹出一个固定比例的取景框，拖动移动、滑杆缩放；确定后输出裁好的图片（之后 uploadImage 会再压缩）
// cropImage(file, 4/3) → Promise<File | null>（null = 取消）；选「用原图」就原样返回
export function cropImage(file, aspect = 1, { round = false } = {}) {
  if (!file || !/^image\/(png|jpe?g|webp|bmp)$/i.test(file.type || '')) return Promise.resolve(file)
  return new Promise((resolve) => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const done = (v) => { root.unmount(); host.remove(); resolve(v) }
    root.render(<CropDialog file={file} aspect={aspect} round={round} onDone={done} />)
  })
}

const T = {
  zh: { title: '裁切图片', hint: '拖动图片调整位置，滑杆放大缩小', zoom: '缩放', orig: '用原图', cancel: '取消', ok: '确定' },
  en: { title: 'Crop image', hint: 'Drag to move, use the slider to zoom', zoom: 'Zoom', orig: 'Use original', cancel: 'Cancel', ok: 'Done' },
  ko: { title: '이미지 자르기', hint: '끌어서 위치를 옮기고 슬라이더로 확대·축소하세요', zoom: '확대', orig: '원본 사용', cancel: '취소', ok: '확인' },
}

function CropDialog({ file, aspect, round, onDone }) {
  const lang = (localStorage.getItem('lang') || 'zh').slice(0, 2)
  const t = T[lang] || T.zh
  const [img, setImg] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 }) // 图片中心相对取景框中心的偏移（屏幕像素）
  const drag = useRef(null)
  const W = Math.min(560, window.innerWidth - 48)
  const H = Math.round(W / aspect) > window.innerHeight * 0.55 ? Math.round(window.innerHeight * 0.55) : Math.round(W / aspect)
  const FW = Math.round(H * aspect) // 取景框实际宽
  const url = useRef(URL.createObjectURL(file)).current
  useEffect(() => { const i = new Image(); i.onload = () => setImg(i); i.src = url; return () => URL.revokeObjectURL(url) }, [url])
  useEffect(() => { const k = (e) => e.key === 'Escape' && onDone(null); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onDone])

  // 基础缩放：图片刚好盖满取景框
  const base = img ? Math.max(FW / img.width, H / img.height) : 1
  const s = base * zoom
  const dw = img ? img.width * s : 0, dh = img ? img.height * s : 0
  const clamp = (p) => ({ x: Math.max(-(dw - FW) / 2, Math.min((dw - FW) / 2, p.x)), y: Math.max(-(dh - H) / 2, Math.min((dh - H) / 2, p.y)) })
  useEffect(() => { setPos((p) => clamp(p)) }, [zoom, img]) // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, p: pos } }
  const move = (e) => { if (!drag.current) return; const d = drag.current; setPos(clamp({ x: d.p.x + e.clientX - d.x, y: d.p.y + e.clientY - d.y })) }
  const up = () => { drag.current = null }
  const wheel = (e) => setZoom((z) => Math.max(1, Math.min(4, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))))

  const ok = () => {
    // 取景框在原图上的范围
    const sw = FW / s, sh = H / s
    const sx = img.width / 2 - pos.x / s - sw / 2, sy = img.height / 2 - pos.y / s - sh / 2
    const outW = Math.round(Math.min(1600, sw)), outH = Math.round(outW / aspect)
    const c = document.createElement('canvas'); c.width = outW; c.height = outH
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH)
    c.toBlob((b) => onDone(b ? new File([b], (file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.92)
  }

  return (
    <div className="fixed inset-0 z-[100] bg-ink/60 grid place-items-center p-4" onClick={() => onDone(null)}>
      <div className="bg-bg rounded-2xl shadow-2xl p-5 sm:p-6 grid gap-4 max-w-full" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t.title}>
        <div>
          <p className="text-[18px] font-medium">{t.title}</p>
          <p className="text-[13px] text-muted mt-1">{t.hint}</p>
        </div>
        <div className="mx-auto relative overflow-hidden bg-[#EDE6DA] touch-none select-none cursor-grab active:cursor-grabbing" style={{ width: FW, height: H }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
          {img && <img src={url} alt="" draggable={false} className="absolute max-w-none pointer-events-none"
            style={{ width: dw, height: dh, left: FW / 2 - dw / 2 + pos.x, top: H / 2 - dh / 2 + pos.y }} />}
          {round && <div className="absolute inset-0 pointer-events-none rounded-full" style={{ boxShadow: '0 0 0 9999px rgba(250,247,241,.55)' }} />}
          <div className="absolute inset-0 pointer-events-none border-2 border-white/80" />
        </div>
        <label className="flex items-center gap-3 text-[14px] text-muted">
          {t.zoom}
          <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[#CA4B20]" />
        </label>
        <div className="flex flex-wrap gap-2 justify-end">
          <button onClick={() => onDone(file)} className="h-10 px-4 rounded-lg text-[14px] text-muted hover:text-ink mr-auto">{t.orig}</button>
          <button onClick={() => onDone(null)} className="h-10 px-4 rounded-lg border border-line bg-white text-[15px]">{t.cancel}</button>
          <button onClick={ok} disabled={!img} className="h-10 px-5 rounded-lg bg-primary text-white text-[15px] font-medium disabled:opacity-50">{t.ok}</button>
        </div>
      </div>
    </div>
  )
}
