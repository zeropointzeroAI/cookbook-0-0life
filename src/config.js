// Supabase 的公开连接信息（anon / publishable key 本来就是公开的，可以放进代码）
// 安全由数据库的行级权限（RLS）保证。service_role / secret key 绝对不能放这里。
export const SUPABASE_URL = 'https://gpuppqxauriliwdnggzn.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_2YuyZ1zHKMjOGwegqf1Zag_AX7HMVkU'

// 超级管理员（只用于界面显示；真正的权限判断在数据库函数 is_super_admin() 里）
export const SUPER_ADMIN_EMAIL = '0.0zeropointlife@gmail.com'

// 在 Supabase 后台配置好 Google 登录后改成 true
export const GOOGLE_LOGIN_ENABLED = false

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
