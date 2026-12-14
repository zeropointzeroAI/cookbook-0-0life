import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const AuthCtx = createContext(null)

// 登录状态 + 角色。角色以数据库函数为准，前端只用来决定显示什么。
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [roles, setRoles] = useState({ isAdmin: false, isSuper: false })
  const [ready, setReady] = useState(!supabase)

  const loadRoles = useCallback(async (s) => {
    if (!supabase || !s) { setRoles({ isAdmin: false, isSuper: false }); return }
    const { data, error } = await supabase.rpc('my_roles')
    if (error) { console.error(error); setRoles({ isAdmin: false, isSuper: false }); return }
    const row = Array.isArray(data) ? data[0] : data
    setRoles({ isAdmin: Boolean(row?.is_admin), isSuper: Boolean(row?.is_super) })
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadRoles(data.session)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // 不能在回调里直接 await supabase 调用，放到下一轮
      setTimeout(() => loadRoles(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadRoles])

  const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}`

  const value = {
    ready,
    session,
    user: session?.user ?? null,
    ...roles,
    refreshRoles: () => loadRoles(session),
    signInWithEmail: (email) => supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } }),
    signInWithGoogle: () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }),
    signOut: () => supabase.auth.signOut(),
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
