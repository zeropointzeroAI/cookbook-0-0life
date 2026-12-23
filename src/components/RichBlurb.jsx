import { useRef, useState } from 'react'
import { imgUrl, uploadImage } from '../lib/api.js'

// 简介的简单格式：一行一段；**文字** 加粗；单独一行 ![](图片网址) 显示图片
const IMG = /^!\[[^\]]*\]\((\S+?)\)$/

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((s, k) =>
    s.startsWith('**') && s.endsWith('**') && s.length > 4 ? <strong key={k} className="font-semibold text-ink not-italic">{s.slice(2, -2)}</strong> : s)
}

export function RichBlurb({ text, className = '' }) {
  if (!text) return null
  const lines = text.split(/\n+/).map((x) => x.trim()).filter(Boolean)
  return (
    <div className={`flex flex-col gap-[1.6em] ${className}`}>
      {lines.map((x, k) => {
        const m = x.match(IMG)
        return m
          ? <img key={k} src={imgUrl(m[1])} alt="" loading="lazy" className="w-full max-w-xl rounded-xl border border-line" />
          : <p key={k}>{inline(x)}</p>
      })}
    </div>
  )
}

// 编辑框：加粗 + 插入图片（上传或贴网址）
export function BlurbField({ value, onChange, placeholder, userId, className = '' }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const insert = (before, after = '', fallback = '') => {
    const el = ref.current; const v = value || ''
    const a = el ? el.selectionStart : v.length; const b = el ? el.selectionEnd : v.length
    const mid = v.slice(a, b) || fallback
    const next = v.slice(0, a) + before + mid + after + v.slice(b)
    onChange(next)
    requestAnimationFrame(() => { if (el) { el.focus(); const pos = a + before.length + mid.length + after.length; el.setSelectionRange(pos, pos) } })
  }
  const addImage = (url) => { if (url) insert(`\n![](${url.trim()})\n`) }
  const upload = async (f) => { if (!f) return; setBusy(true); try { addImage(await uploadImage(f, userId, 'categories')) } catch (e) { alert(e.message) } finally { setBusy(false) } }
  const btn = 'h-9 px-3 rounded-lg border border-line bg-card hover:bg-white text-[14px] inline-flex items-center gap-1 cursor-pointer'
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btn} font-bold`} onClick={() => insert('**', '**', '加粗文字')}>B 加粗</button>
        <label className={btn}>{busy ? '上传中…' : '🖼 上传图片'}<input type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }} /></label>
        <button type="button" className={btn} onClick={() => addImage(prompt('图片网址'))}>🔗 图片网址</button>
      </div>
      <textarea ref={ref} rows={4} className={`${className} resize-y`} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
