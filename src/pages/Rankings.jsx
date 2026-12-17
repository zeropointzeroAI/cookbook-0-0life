import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js'

// 排行榜：泡泡地图 / 清单（public/rankmap.html，嵌在页面里，铺满导航栏下面的空间）
// 点「查看详情」→ 分类详情页；点「返回」→ 回到用户来的那一页
export default function Rankings() {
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
      if (e.data?.type === 'rank-open' && e.data.slug) navigate(`/rankings/${e.data.slug}`)
      if (e.data?.type === 'rank-back') {
        if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
        else navigate('/')
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [navigate])

  const src = `${import.meta.env.BASE_URL}rankmap.html?lang=${lang}&sb=${encodeURIComponent(SUPABASE_URL)}&k=${encodeURIComponent(SUPABASE_ANON_KEY)}`
  return (
    <main>
      <h1 className="sr-only">{t('rank.title')}</h1>
      <iframe ref={ref} key={lang} src={src} title={t('rank.title')} className="block w-full border-0" style={{ height: h }} />
    </main>
  )
}
