import { useEffect, useState } from 'react'

// 国旗：flag-icons 的 SVG，按需加载（只下载用到的那一面）
const FLAGS = import.meta.glob('/node_modules/flag-icons/flags/4x3/*.svg', { query: '?url', import: 'default' })
export default function Flag({ code, className = '', title }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let alive = true
    const load = code && FLAGS[`/node_modules/flag-icons/flags/4x3/${String(code).toLowerCase()}.svg`]
    if (load) load().then((u) => alive && setSrc(u)); else setSrc(null)
    return () => { alive = false }
  }, [code])
  if (!src) return null
  return <img src={src} alt={title || code} title={title} className={`inline-block w-6 h-[18px] rounded-[2px] object-cover shadow-[0_0_0_1px_#E8E1D6] ${className}`} />
}
