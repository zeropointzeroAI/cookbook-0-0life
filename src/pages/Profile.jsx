import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getProfile, getProfileStats, listUserRecipes, listUserBookmarks, isFollowing, setFollow, getBookmarkCounts } from '../lib/api.js'
import { countryName } from '../lib/countries.js'
import { RecipeCard } from '../components/Cards.jsx'
import Avatar from '../components/Avatar.jsx'
import Flag from '../components/Flag.jsx'
import ShareButton from '../components/ShareButton.jsx'
import { PencilIcon } from '../components/Icons.jsx'

const HOT = 100 // 超过 100 人收藏 = 人气菜谱（Hot）

// 个人主页（方案 A：居中杂志）：头像、昵称、@名 · 国家 国旗、介绍、数字、关注；标签：菜谱 / 收藏 / 一周计划
export default function Profile() {
  const { key } = useParams()
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const nav = useNavigate()
  const [tick, setTick] = useState(0)
  const p = useAsync(() => getProfile(key), [key, tick])
  const prof = p.data
  const me = !!user && prof?.id === user.id
  const [tab, setTab] = useState('recipes')
  const stats = useAsync(() => (prof ? getProfileStats(prof.id) : Promise.resolve(null)), [prof?.id, tick])
  const recipes = useAsync(async () => {
    if (!prof) return []
    const list = await listUserRecipes(prof.id, { drafts: me })
    const counts = await getBookmarkCounts(list.map((r) => r.id))
    return list.map((r) => ({ ...r, saves: counts.get(r.id) ?? 0 })).sort((a, b) => (b.saves > HOT) - (a.saves > HOT) || b.saves - a.saves)
  }, [prof?.id, me])
  const saved = useAsync(() => (me && tab === 'saved' ? listUserBookmarks(prof.id) : Promise.resolve([])), [prof?.id, me, tab])
  const [follow, setF] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (prof && user) isFollowing(user.id, prof.id).then(setF) }, [prof, user])
  useEffect(() => { if (prof) document.title = `${prof.display_name || '@' + (prof.handle || '')} · 0.0_Cook` }, [prof])

  if (p.loading && !prof) return <main className="max-w-5xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!prof) return <main className="max-w-5xl mx-auto px-4 py-16"><p className="card p-6">{t('pf.notFound')}</p></main>

  async function toggleFollow() {
    if (!user) { nav('/login'); return }
    setBusy(true)
    try { await setFollow(prof.id, !follow); setF(!follow); setTick((x) => x + 1) } catch { /* ignore */ }
    setBusy(false)
  }
  const s = stats.data || {}
  const Num = ({ n, label }) => <span><b className="font-serif font-medium text-[26px] text-ink mr-1.5">{n ?? '–'}</b>{label}</span>
  const tabs = [['recipes', me ? t('pf.tabRecipes') : t('pf.tabRecipesOther')], ...(me ? [['saved', t('pf.tabSaved')], ['plan', t('pf.tabPlan')]] : [])]
  const list = tab === 'saved' ? saved : recipes

  return (
    <main className="max-w-[1100px] mx-auto px-4 sm:px-8 py-12 sm:py-16 text-center">
      <div className="relative w-32 h-32 mx-auto">
        <Avatar user={prof} size={128} className="border border-line" />
        {me && (
          <Link to="/settings?avatar=1" aria-label={t('pf.editAvatar')} title={t('pf.editAvatar')}
            className="absolute right-0 bottom-1 w-10 h-10 rounded-full bg-ink text-white grid place-items-center border-[3px] border-bg hover:bg-primary">
            <PencilIcon width={16} height={16} />
          </Link>
        )}
      </div>
      <h1 className="mt-7 font-serif text-[40px] sm:text-[56px] leading-[1.1]">{prof.display_name || `@${prof.handle || ''}`}</h1>
      {(prof.handle || prof.country) && (
        <p className="mt-3 text-[15px] text-muted flex justify-center items-center gap-2">
          <span>{[prof.handle && `@${prof.handle}`, prof.country && countryName(prof.country, lang)].filter(Boolean).join(' · ')}</span>
          {prof.country && <Flag code={prof.country} title={countryName(prof.country, lang)} />}
        </p>
      )}
      {prof.bio && <p className="mt-5 mx-auto max-w-[520px] font-serif italic text-[19px] leading-relaxed text-muted">{prof.bio}</p>}

      <div className="mt-7 flex justify-center gap-8 sm:gap-10 text-[15px] text-muted">
        <Num n={s.recipes} label={t('pf.recipes')} /><Num n={s.followers} label={t('pf.followers')} /><Num n={s.following} label={t('pf.following')} />
      </div>

      <div className="mt-7 flex justify-center gap-2.5">
        {me
          ? <Link to="/settings" className="h-[46px] px-7 rounded-full border border-line bg-card hover:bg-white inline-flex items-center text-[15px]">{t('pf.edit')}</Link>
          : <button type="button" disabled={busy} onClick={toggleFollow}
              className={`h-[46px] px-8 rounded-full text-[15px] font-medium ${follow ? 'border border-line bg-card text-ink' : 'bg-primary text-white'}`}>{follow ? t('pf.unfollow') : t('pf.follow')}</button>}
        <ShareButton round url={`${location.origin}${import.meta.env.BASE_URL}#/u/${prof.handle || prof.id}`} title={prof.display_name || prof.handle} />
      </div>

      <nav className="mt-14 flex justify-center gap-8 sm:gap-10 border-b border-line text-[16px]" aria-label={t('pf.me')}>
        {tabs.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-current={tab === k}
            className={`py-3.5 -mb-px border-b-2 ${tab === k ? 'border-ink font-medium' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>
        ))}
      </nav>

      <div className="mt-10 text-left">
        {tab === 'plan' ? (
          <p className="card p-6 text-center"><Link to="/shelf" className="text-primary hover:underline">{t('pf.planSoon')}</Link></p>
        ) : list.loading ? <p className="text-muted text-center">{t('common.loading')}</p>
          : list.data?.length ? (
            <>
              {tab === 'saved' && <p className="mb-6 text-center text-[13px] text-muted">🔒 {t('pf.savedPrivate')}</p>}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {list.data.map((r) => <RecipeCard key={r.id} item={r} hot={tab === 'recipes' && r.saves > HOT} />)}
              </div>
            </>
          ) : <p className="text-muted text-center">{tab === 'saved' ? t('pf.noSaved') : t('pf.noRecipes')}</p>}
      </div>
    </main>
  )
}
