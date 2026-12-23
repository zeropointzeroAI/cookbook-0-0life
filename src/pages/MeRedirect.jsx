import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useMyProfile } from '../lib/useMyProfile.js'

// /me → 自己的主页（有 @名用 @名，没有就用 id）
export default function MeRedirect() {
  const { user, ready } = useAuth()
  const p = useMyProfile()
  const nav = useNavigate()
  useEffect(() => {
    if (ready && !user) nav('/login', { replace: true })
    else if (user) nav(`/u/${p?.handle || user.id}`, { replace: true })
  }, [ready, user, p, nav])
  return null
}
