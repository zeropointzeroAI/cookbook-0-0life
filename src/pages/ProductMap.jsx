import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js'

// 点大泡泡后：泡泡地图直接打开这个大类（public/rankmap.html#food），铺满导航栏下面
export default function ProductMap({ domain: fixed, view, backTo = '/products' }) {
  const params = useParams()
  const domain = fixed || params.domain
  const { lang, t } = useI18n()
  const navigate = useNavigate()
  const ref = useRef(null)
  const [h, setH] = useState(600)

  useEffect(() => {
    const fit = () => ref.current && setH(Math.max(420, window.innerHeight - ref.current.getBoundingClientRect().top))
    fit(); window.addEventListener('resize', fit)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('resize', fit); document.body.style.overflow = prev }
  }, [])

  useEffect(() => {
    const onMsg = (e) => {
      if (e.source !== ref.current?.contentWindow) return
      if (e.data?.type === 'rank-open' && e.data.slug) navigate(`/products/c/${e.data.slug}`)
      if (e.data?.type === 'rank-back') navigate(backTo)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [navigate, backTo])

  const src = `${import.meta.env.BASE_URL}rankmap.html?lang=${lang}&sb=${encodeURIComponent(SUPABASE_URL)}&k=${encodeURIComponent(SUPABASE_ANON_KEY)}${view ? `&view=${view}` : ''}#${domain}`
  return (
    <main>
      <h1 className="sr-only">{t('list.products')}</h1>
      <iframe ref={ref} key={lang + domain + (view || '')} src={src} title={t('list.products')} className="block w-full border-0" style={{ height: h }} />
    </main>
  )
}
