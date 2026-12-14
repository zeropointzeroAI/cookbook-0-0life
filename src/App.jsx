import { HashRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider, useI18n } from './lib/i18n.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { isConfigured } from './config.js'
import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Admin from './pages/Admin.jsx'

function SetupBanner() {
  const { t } = useI18n()
  if (isConfigured) return null
  return (
    <div className="bg-ink text-white">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-24 py-3 text-sm">
        <strong className="font-semibold">{t('setup.title')}</strong> · {t('setup.body')}
      </div>
    </div>
  )
}

function Soon({ title }) {
  return (
    <main className="max-w-5xl mx-auto px-4 py-16">
      <h1 className="font-serif text-4xl">{title}</h1>
      <p className="mt-4 text-muted">P1</p>
    </main>
  )
}

function Shell() {
  const { t } = useI18n()
  return (
    <>
      <SetupBanner />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/recipes/*" element={<Soon title={t('nav.recipes')} />} />
        <Route path="/shelf" element={<Soon title={t('nav.shelf')} />} />
        <Route path="*" element={<Soon title="404" />} />
      </Routes>
    </>
  )
}

// GitHub Pages 不支持前端路由的刷新，所以用 #/ 形式的地址（HashRouter）
export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </AuthProvider>
    </I18nProvider>
  )
}
