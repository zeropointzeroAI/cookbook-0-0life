// Supabase 的公开连接信息（anon / publishable key 本来就是公开的，可以放进代码）
// 安全由数据库的行级权限（RLS）保证。service_role / secret key 绝对不能放这里。
export const SUPABASE_URL = 'https://gpuppqxauriliwdnggzn.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_2YuyZ1zHKMjOGwegqf1Zag_AX7HMVkU'

// 超级管理员（只用于界面显示；真正的权限判断在数据库函数 is_super_admin() 里）
export const SUPER_ADMIN_EMAIL = '0.0zeropointlife@gmail.com'

// 「联系我们」留言除了存进数据库，还会发一封邮件到这个邮箱（经 FormSubmit 转发，标题带「[0.0_Life 网站留言]」）
// 留空 = 只存数据库，在管理后台查看
export const CONTACT_EMAIL = '0.0zeropointlife@gmail.com'

// Google 登录：在 Supabase 后台打开 Google 提供方后，登录页会自动显示按钮，不用改代码

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
