import { createContext, useContext, useEffect, useState } from 'react'

export const LANGS = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'English' },
  { code: 'ko', label: '한국어' },
]

// 界面文字。内容（菜谱标题等）的三语存在数据库的 jsonb 字段里，用 pick() 取。
const DICT = {
  zh: {
    'nav.home': '首页', 'nav.recipes': '全部菜谱', 'nav.shelf': '我的菜谱夹', 'nav.admin': '管理后台',
    'auth.signIn': '登录', 'auth.signOut': '退出登录', 'auth.title': '登录 Cook Book',
    'auth.emailLabel': '邮箱', 'auth.emailHint': '我们会给你发一封邮件，点里面的链接即可登录，不需要密码。',
    'auth.sendLink': '发送登录链接', 'auth.sent': '登录链接已发送，请到邮箱查收（也看看垃圾邮件）。',
    'auth.google': '用 Google 登录', 'auth.or': '或',
    'home.eyebrow': 'Cook with AI', 'home.title': 'Keep your favorite recipes',
    'home.subtitle': '无论在书里还是网上看到的菜谱，都收在一个地方。',
    'home.add': '添加我的菜谱', 'home.browse': '看看别人的菜谱',
    'home.p0': '网站正在搭建中：首页轮播、瀑布流和菜谱夹会在下一期（P1）上线。',
    'admin.title': '管理后台', 'admin.members': '成员与角色', 'admin.onlyAdmins': '只有管理员可以查看这个页面。',
    'admin.grantTitle': '任命管理员', 'admin.grantHint': '输入对方注册时用的邮箱。对方需要先登录过一次网站。',
    'admin.grant': '设为管理员', 'admin.revoke': '撤销管理员', 'admin.onlySuper': '只有超级管理员可以任命或撤销管理员。',
    'admin.role.super': '超级管理员', 'admin.role.admin': '管理员', 'admin.role.member': '成员',
    'admin.joined': '加入时间', 'admin.empty': '还没有成员。',
    'setup.title': '还差一步：连接数据库', 'setup.body': '在 src/config.js 里填入 Supabase 的 Project URL 和 anon key 后，登录和数据功能就会启用。',
    'common.loading': '加载中…', 'common.error': '出错了：',
  },
  en: {
    'nav.home': 'Home', 'nav.recipes': 'All recipes', 'nav.shelf': 'My recipe box', 'nav.admin': 'Admin',
    'auth.signIn': 'Sign in', 'auth.signOut': 'Sign out', 'auth.title': 'Sign in to Cook Book',
    'auth.emailLabel': 'Email', 'auth.emailHint': "We'll email you a link. Click it to sign in — no password needed.",
    'auth.sendLink': 'Email me a sign-in link', 'auth.sent': 'Check your inbox (and spam) for the sign-in link.',
    'auth.google': 'Continue with Google', 'auth.or': 'or',
    'home.eyebrow': 'Cook with AI', 'home.title': 'Keep your favorite recipes',
    'home.subtitle': 'Whatever you find in books or online, let’s keep everything in one place.',
    'home.add': 'Add my recipe', 'home.browse': 'View others recipes',
    'home.p0': 'Under construction: the hero carousel, masonry feed and recipe box arrive in the next phase (P1).',
    'admin.title': 'Admin', 'admin.members': 'Members & roles', 'admin.onlyAdmins': 'Only admins can view this page.',
    'admin.grantTitle': 'Make someone an admin', 'admin.grantHint': 'Enter the email they signed up with. They need to have signed in once.',
    'admin.grant': 'Make admin', 'admin.revoke': 'Remove admin', 'admin.onlySuper': 'Only the super admin can add or remove admins.',
    'admin.role.super': 'Super admin', 'admin.role.admin': 'Admin', 'admin.role.member': 'Member',
    'admin.joined': 'Joined', 'admin.empty': 'No members yet.',
    'setup.title': 'One step left: connect the database', 'setup.body': 'Fill in the Supabase Project URL and anon key in src/config.js to turn on sign-in and data.',
    'common.loading': 'Loading…', 'common.error': 'Something went wrong: ',
  },
  ko: {
    'nav.home': '홈', 'nav.recipes': '전체 레시피', 'nav.shelf': '내 레시피함', 'nav.admin': '관리자',
    'auth.signIn': '로그인', 'auth.signOut': '로그아웃', 'auth.title': 'Cook Book 로그인',
    'auth.emailLabel': '이메일', 'auth.emailHint': '이메일로 로그인 링크를 보내드려요. 비밀번호는 필요 없어요.',
    'auth.sendLink': '로그인 링크 받기', 'auth.sent': '메일함(스팸함 포함)에서 로그인 링크를 확인하세요.',
    'auth.google': 'Google로 계속하기', 'auth.or': '또는',
    'home.eyebrow': 'Cook with AI', 'home.title': 'Keep your favorite recipes',
    'home.subtitle': '책이나 온라인에서 찾은 레시피를 한곳에 모아두세요.',
    'home.add': '내 레시피 추가', 'home.browse': '다른 레시피 보기',
    'home.p0': '사이트 준비 중: 메인 배너, 메이슨리 피드, 레시피함은 다음 단계(P1)에서 열립니다.',
    'admin.title': '관리자', 'admin.members': '회원과 역할', 'admin.onlyAdmins': '관리자만 볼 수 있는 페이지입니다.',
    'admin.grantTitle': '관리자 지정', 'admin.grantHint': '상대방이 가입한 이메일을 입력하세요. 한 번 이상 로그인한 적이 있어야 합니다.',
    'admin.grant': '관리자로 지정', 'admin.revoke': '관리자 해제', 'admin.onlySuper': '최고 관리자만 관리자를 지정하거나 해제할 수 있습니다.',
    'admin.role.super': '최고 관리자', 'admin.role.admin': '관리자', 'admin.role.member': '회원',
    'admin.joined': '가입일', 'admin.empty': '아직 회원이 없습니다.',
    'setup.title': '마지막 단계: 데이터베이스 연결', 'setup.body': 'src/config.js에 Supabase Project URL과 anon key를 넣으면 로그인과 데이터 기능이 켜집니다.',
    'common.loading': '불러오는 중…', 'common.error': '오류가 발생했어요: ',
  },
}

const I18nCtx = createContext(null)
const KEY = 'cookbook.lang'

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && DICT[saved]) return saved
  } catch { /* 无痕模式等 */ }
  const nav = (navigator.language || 'zh').slice(0, 2)
  return DICT[nav] ? nav : 'en'
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
    try { localStorage.setItem(KEY, lang) } catch { /* ignore */ }
  }, [lang])
  const t = (k) => DICT[lang][k] ?? DICT.en[k] ?? k
  // 从三语 jsonb 里取当前语言，缺了就依次退回 en / zh / 任意一种
  const pick = (obj) => (obj && (obj[lang] || obj.en || obj.zh || Object.values(obj)[0])) || ''
  return <I18nCtx.Provider value={{ lang, setLang, t, pick }}>{children}</I18nCtx.Provider>
}

export const useI18n = () => useContext(I18nCtx)
