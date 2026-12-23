import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { I18nProvider, useI18n } from './lib/i18n.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { isConfigured } from './config.js'
import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Admin from './pages/Admin.jsx'
import Browse from './pages/Browse.jsx'
import RecipeEditor from './pages/RecipeEditor.jsx'
import Profile from './pages/Profile.jsx'
import Settings from './pages/Settings.jsx'
import CookPlan from './pages/CookPlan.jsx'
import MeRedirect from './pages/MeRedirect.jsx'
import Mission from './pages/Mission.jsx'
import RecipeDetail from './pages/RecipeDetail.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import ProductEditor from './pages/ProductEditor.jsx'
import IngredientPage from './pages/IngredientPage.jsx'
import Shelf from './pages/Shelf.jsx'
import Products from './pages/Products.jsx'
import ThemeRanking from './pages/ThemeRanking.jsx'
import ProductMap from './pages/ProductMap.jsx'
import RankDetail from './pages/RankDetail.jsx'

function SetupBanner() {
  const { t } = useI18n()
  if (isConfigured) return null
  return (
    <div className="bg-ink text-white">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-3 text-sm">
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

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0); document.title = '0.0_Cook' }, [pathname])
  return null
}

function Shell() {
  const { t } = useI18n()
  return (
    <>
      <SetupBanner />
      <ScrollTop />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/recipes" element={<Browse type="recipe" />} />
        <Route path="/recipes/new" element={<RecipeEditor />} />
        <Route path="/recipes/:id/edit" element={<RecipeEditor />} />
        <Route path="/recipes/:id" element={<RecipeDetail />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/top/:id" element={<ThemeRanking />} />
        <Route path="/products/map/:domain" element={<ProductMap />} />
        <Route path="/library" element={<ProductMap domain="food" view="list" backTo="/" />} />
        <Route path="/products/c/:slug" element={<RankDetail />} />
        <Route path="/products/:id/edit" element={<ProductEditor />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/ingredients/:id" element={<IngredientPage />} />
        <Route path="/shelf" element={<Shelf />} />
        <Route path="/mission" element={<Mission />} />
        <Route path="/u/:key" element={<Profile />} />
        <Route path="/me" element={<MeRedirect />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/plan" element={<CookPlan />} />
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
