import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { useAuth } from './auth.jsx'

// 当前登录者的资料（头像、昵称、@名…）；资料改了以后发 'profile-updated' 事件刷新
export function useMyProfile() {
  const { user } = useAuth()
  const [p, setP] = useState(null)
  useEffect(() => {
    if (!user || !supabase) { setP(null); return }
    let alive = true
    const load = () => supabase.from('profiles').select('*').eq('id', user.id).maybeSingle().then(({ data }) => alive && setP(data))
    load()
    window.addEventListener('profile-updated', load)
    return () => { alive = false; window.removeEventListener('profile-updated', load) }
  }, [user])
  return p
}
