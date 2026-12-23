import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { getItem, listCategories, listTags, setItemTags, uploadImage, imgUrl, imageFromClipboard, addNewIngredients } from '../lib/api.js'
import { suggestDietTags, mealTagFromCategory } from '../lib/tagSuggest.js'
import { loadIngredientIndex, lineIngredientIds, resetIngredientIndex } from '../lib/ingredients.js'
import { parseLine } from '../lib/ingredients.js'
import { parsePasted, importFromUrl, imageFile } from '../lib/recipeImport.js'
import { parseVideo, youtubeId } from '../lib/video.js'
import { AI_SITES, IMAGE_AI_SITES, recipeCreatePrompt, coverImagePrompt } from '../lib/prompts.js'
import { StepImages, SegmentMarker } from '../components/StepMedia.jsx'
import { ArrowUpIcon, ArrowDownIcon, TrashIcon, PlusIcon } from '../components/Icons.jsx'

const L3 = () => ({ zh: '', en: '', ko: '' })
const tri = (v) => ({ zh: v?.zh ?? '', en: v?.en ?? '', ko: v?.ko ?? '' })
const key = () => crypto.randomUUID()
const newIng = () => ({ k: key(), amount: '', unit: '', name: L3(), buyMode: 'auto', buyUrl: '' })
const newStep = () => ({ k: key(), text: L3(), images: [], start: null, end: null })
const newGroup = (name = L3()) => ({ k: key(), group: true, name, amount: '', unit: '', buyMode: 'auto', buyUrl: '' })

// 旧数据（字符串）和新数据（对象）都转成编辑用的行
function toIngRow(raw) {
  if (raw && typeof raw === 'object' && raw.group) return newGroup(tri(raw.group))
  const p = parseLine(raw)
  const buy = raw && typeof raw === 'object' ? raw.buy : undefined
  return {
    k: key(), amount: p.amount, unit: p.unit,
    name: { zh: p.zh, en: p.en, ko: p.ko },
    buyMode: buy === false ? 'none' : buy?.url ? 'custom' : 'auto',
    buyUrl: buy?.url ?? '',
  }
}
const toStepRow = (s) => ({ k: key(), text: typeof s === 'string' ? { zh: '', en: s, ko: '' } : tri(s?.text), images: Array.isArray(s?.images) ? s.images : [], start: s?.start ?? null, end: s?.end ?? null })

function move(list, i, d) {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next
}

function Field({ label, hint, children }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-[13px] text-muted">{hint}</span>}
    </label>
  )
}

export default function RecipeEditor() {
  const { id } = useParams()
  const editing = Boolean(id)
  const nav = useNavigate()
  const { session, isAdmin, ready } = useAuth()
  const authLoading = !ready
  const { t, lang: uiLang, pick } = useI18n()
  const [lang, setLang] = useState(uiLang) // 正在填写的语言
  const [loaded, setLoaded] = useState(!editing)
  const [authorId, setAuthorId] = useState(null)
  const [title, setTitle] = useState(L3())
  const [summary, setSummary] = useState(L3())
  const [cover, setCover] = useState('')
  const [media, setMedia] = useState([]) // 封面之外的图片 / 视频：[{type, url}]
  const [videoUrl, setVideoUrl] = useState('')
  const mediaRef = useRef(null)
  const hasMediaCol = useRef(false) // 数据库已加 media 字段时才保存它（没跑 0007 迁移也不会报错）
  const [minutes, setMinutes] = useState('')
  const [difficulty, setDifficulty] = useState('easy')
  const [servings, setServings] = useState(2)
  const [cuisine, setCuisine] = useState('')
  const [cats, setCats] = useState([])
  const [allCats, setAllCats] = useState([])
  const [allTags, setAllTags] = useState([])
  const [tags, setTags] = useState([]) // 选中的标签 slug
  const [ings, setIngs] = useState([newIng(), newIng(), newIng()])
  const [steps, setSteps] = useState([newStep(), newStep()])
  const [status, setStatus] = useState('draft')
  const [featured, setFeatured] = useState(false)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState(null) // { type: 'error'|'ok', text }
  const [paste, setPaste] = useState(null)
  const fileRef = useRef(null)
  const coverRef2 = useRef(null) // AI 区里的「上传封面」（详细编辑收起时也能用）
  const [imp, setImp] = useState({ open: !editing, text: '', url: '' })
  const [ask, setAsk] = useState('') // 想做的菜名 / 网址
  const [copied, setCopied] = useState(false)
  const [imgCopied, setImgCopied] = useState(false)
  const [page, setPage] = useState({ url: '', data: null, state: '' }) // 网站先读网页（给不能上网的 AI 用）
  useEffect(() => {
    const u = ask.trim()
    if (!/^https?:\/\//i.test(u) || /youtube|youtu\.be|bilibili|vimeo/i.test(u)) { setPage({ url: '', data: null, state: '' }); return }
    if (page.url === u) return
    setPage({ url: u, data: null, state: 'reading' })
    const timer = setTimeout(() => {
      importFromUrl(u).then((d) => {
        const one = (o) => o?.[d.lang] || o?.en || o?.zh || o?.ko || ''
        setPage({ url: u, state: 'ok', data: { title: one(d.title), summary: one(d.summary), minutes: d.minutes, servings: d.servings,
          ingredients: d.ingredients.map((x) => [x.amount, x.unit, one(x.name)].filter(Boolean).join(' ')), steps: d.steps.map((x) => one(x.text)) } })
      }).catch(() => setPage({ url: u, data: null, state: 'fail' }))
    }, 700)
    return () => clearTimeout(timer)
  }, [ask]) // eslint-disable-line react-hooks/exhaustive-deps
  const [filled, setFilled] = useState('')
  const [detail, setDetail] = useState(editing) // 新建时默认收起，编辑已有菜谱时展开
  const [segOpen, setSegOpen] = useState(null) // 正在标视频片段的步骤

  // 一键导入：把整理好的数据填进表单（会替换当前内容）
  function applyImport(d) {
    if (Object.values(d.title).some(Boolean)) setTitle(d.title)
    if (Object.values(d.summary).some(Boolean)) setSummary(d.summary)
    if (d.minutes !== '' && d.minutes != null) setMinutes(d.minutes)
    if (d.servings !== '' && d.servings != null) setServings(d.servings)
    setDifficulty(d.difficulty || 'easy')
    if (d.cuisine) setCuisine(d.cuisine)
    if (d.cover) setCover(d.cover)
    const slugs = [...d.categories, d.cuisine].filter(Boolean).map((x) => String(x).toLowerCase())
    const ids = allCats.filter((c) => slugs.includes(c.slug)).map((c) => c.id)
    if (ids.length) setCats(ids)
    const tagSlugs = [...(Array.isArray(d.tags) ? d.tags : []), mealTagFromCategory(d.category), slugs.includes('no-sugar') && 'no-sugar'].filter(Boolean)
    if (tagSlugs.length) setTags((x) => [...new Set([...x, ...tagSlugs])])
    if (d.ingredients.length) setIngs(d.ingredients.map(toIngRow))
    if (d.steps.length) setSteps(d.steps.map(toStepRow))
    if (d.video && parseVideo(d.video)?.embed) setMedia((m) => (m.some((x) => x.url === d.video) ? m : [...m, { type: 'video', url: d.video }]))
    const nIng = d.ingredients.filter((x) => !(x && typeof x === 'object' && x.group)).length
    setFilled(t('ai.filled').replace('{title}', d.title[lang] || d.title.zh || d.title.en || d.title.ko || '—').replace('{ings}', String(nIng)).replace('{steps}', String(d.steps.length)))
    const first = ['zh', 'en', 'ko'].find((l) => d.title[l])
    if (d.lang) setLang(d.lang); else if (first && !d.title[lang]) setLang(first)
  }

  function importText() {
    setMsg(null)
    try {
      applyImport(parsePasted(imp.text))
      setImp({ open: true, text: '', url: '' })
      setMsg({ type: 'ok', text: t('imp.done') })
    } catch { setMsg({ type: 'error', text: t('imp.badFormat') }) }
  }

  async function importUrl() {
    setMsg(null); setBusy('import')
    try {
      const d = await importFromUrl(ask.trim())
      applyImport(d)
      const f = imageFile(d.image)
      if (f) { try { setCover(await uploadImage(f, session.user.id, 'recipes')) } catch { /* 图片失败不影响其他内容 */ } }
      setImp({ open: true, text: '', url: '' })
      setMsg({ type: 'ok', text: t('imp.doneUrl').replace('{lang}', LANGS.find((x) => x.code === d.lang)?.label ?? d.lang) })
    } catch (e) {
      const m = e.message
      setMsg({ type: 'error', text: m === 'not-deployed' ? t('imp.notDeployed') : m === 'no recipe data' ? t('imp.noData') : m === 'bad url' ? t('imp.badUrl') : `${t('imp.failed')} (${m})` })
    }
    setBusy('')
  }

  useEffect(() => { listCategories('recipe').then(setAllCats).catch(() => {}) }, [])
  useEffect(() => { listTags().then(setAllTags).catch(() => {}) }, [])
  useEffect(() => { if (!authLoading && !session) nav('/login', { replace: true }) }, [authLoading, session, nav])

  // 编辑：载入已有菜谱
  useEffect(() => {
    if (!editing) return
    getItem(id).then((it) => {
      if (!it) { setMsg({ type: 'error', text: t('recipe.notFound') }); return }
      const r = it.recipe ?? {}
      setAuthorId(it.author?.id ?? null)
      setTitle(tri(it.title)); setSummary(tri(it.summary)); setCover(it.cover_url ?? ''); setMedia(Array.isArray(r.media) ? r.media : []); hasMediaCol.current = 'media' in r
      setMinutes(r.minutes ?? ''); setDifficulty(r.difficulty ?? 'easy'); setServings(r.servings ?? 2); setCuisine(r.cuisine ?? '')
      setCats(it.categories.map((c) => c.id)); setTags((it.tags || []).map((g) => g.slug)); setStatus(it.status); setFeatured(!!it.featured)
      setIngs(Array.isArray(r.ingredients) && r.ingredients.length ? r.ingredients.map(toIngRow) : [newIng()])
      setSteps(Array.isArray(r.steps) && r.steps.length ? r.steps.map(toStepRow) : [newStep()])
      const filled = ['zh', 'en', 'ko'].find((l) => it.title?.[l])
      if (!it.title?.[uiLang] && filled) setLang(filled)
      setLoaded(true)
    }).catch((e) => setMsg({ type: 'error', text: e.message }))
  }, [editing, id]) // eslint-disable-line react-hooks/exhaustive-deps

  const canEdit = !editing || isAdmin || (session && authorId === session.user.id)

  // 每种语言填了多少（标题 + 食材名 + 步骤）
  const progress = useMemo(() => Object.fromEntries(['zh', 'en', 'ko'].map((l) => {
    const all = [title[l], ...ings.filter((x) => Object.values(x.name).some(Boolean)).map((x) => x.name[l]), ...steps.filter((s) => Object.values(s.text).some(Boolean)).map((s) => s.text[l])]
    return [l, all.length ? Math.round((all.filter((v) => v.trim()).length / all.length) * 100) : 0]
  })), [title, ings, steps])

  const setIng = (k, patch) => setIngs((xs) => xs.map((x) => (x.k === k ? { ...x, ...patch } : x)))
  const setStep = (k, text) => setSteps((xs) => xs.map((x) => (x.k === k ? { ...x, text: { ...x.text, [lang]: text } } : x)))

  async function onMediaFiles(files) {
    if (!files?.length) return
    setBusy('media'); setMsg(null)
    try {
      for (const f of files) { const url = await uploadImage(f, session.user.id, 'recipes'); setMedia((m) => [...m, { type: 'image', url }]) }
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    setBusy('')
  }
  function addVideo() {
    const v = parseVideo(videoUrl)
    if (!v) { setMsg({ type: 'error', text: t('media.badLink') }); return }
    setMedia((m) => [...m, { type: 'video', url: v.url }]); setVideoUrl(''); setMsg(null)
  }

  async function onCover(file) {
    if (!file) return
    setBusy('upload'); setMsg(null)
    try { const u = await uploadImage(file, session.user.id, 'recipes', { crop: 4 / 3 }); if (u) setCover(u) }
    catch (e) { setMsg({ type: 'error', text: e.message }) }
    setBusy('')
  }

  function addPasted() {
    const rows = paste.split('\n').map((s) => s.trim()).filter(Boolean).map((line) => {
      const r = toIngRow(line)
      // 粘贴的内容放在当前语言里（解析器只认出中/英时保留它的结果）
      if (!r.name.zh && !r.name.en) r.name[lang] = line
      else if (lang === 'ko' && !r.name.ko) { r.name.ko = r.name.en || r.name.zh; if (!/[가-힣]/.test(r.name.ko)) r.name.ko = '' }
      return r
    })
    setIngs((xs) => [...xs.filter((x) => x.amount || Object.values(x.name).some(Boolean)), ...rows])
    setPaste(null)
  }

  // AI 翻译：只填空着的语言，不覆盖你手动写的
  async function translate() {
    const from = lang
    const targets = ['zh', 'en', 'ko'].filter((l) => l !== from)
    const texts = []
    const slots = []
    const want = (obj, where) => { if (obj[from]?.trim()) targets.forEach((to) => { if (!obj[to]?.trim()) { slots.push({ where, to }); texts.push({ to, text: obj[from] }) } }) }
    want(title, ['title']); want(summary, ['summary'])
    ings.forEach((x) => want(x.name, ['ing', x.k]))
    steps.forEach((s) => want(s.text, ['step', s.k]))
    if (!texts.length) { setMsg({ type: 'ok', text: t('editor.nothingToTranslate') }); return }
    setBusy('ai'); setMsg(null)
    try {
      const { data, error } = await supabase.functions.invoke('translate', { body: { from, items: texts } })
      if (error || !Array.isArray(data?.items)) throw error || new Error('bad response')
      const out = data.items
      slots.forEach(({ where, to }, i) => {
        const v = String(out[i] ?? '').trim()
        if (!v) return
        if (where[0] === 'title') setTitle((o) => ({ ...o, [to]: o[to] || v }))
        else if (where[0] === 'summary') setSummary((o) => ({ ...o, [to]: o[to] || v }))
        else if (where[0] === 'ing') setIngs((xs) => xs.map((x) => (x.k === where[1] ? { ...x, name: { ...x.name, [to]: x.name[to] || v } } : x)))
        else setSteps((xs) => xs.map((x) => (x.k === where[1] ? { ...x, text: { ...x.text, [to]: x.text[to] || v } } : x)))
      })
      setMsg({ type: 'ok', text: t('editor.translated') })
    } catch {
      setMsg({ type: 'error', text: t('editor.aiUnavailable') })
    }
    setBusy('')
  }

  const [ingIndex, setIngIndex] = useState(null)
  useEffect(() => { loadIngredientIndex().then(setIngIndex).catch(() => {}) }, [])
  // 饮食标签按食材自动识别（关键词 + 食材库里标的过敏原），保存时自动打上
  const suggested = useMemo(() => {
    const lines = ings.filter((x) => !x.isGroup && !x.group).map((x) => ({ name: x.name }))
    return suggestDietTags(lines, ingIndex, ingIndex ? lines.map((l) => lineIngredientIds(l, ingIndex)) : null)
  }, [ings, ingIndex])

  async function save(nextStatus) {
    setMsg(null)
    const cleanIngs = ings.filter((x) => x.amount.trim() || Object.values(x.name).some((v) => v.trim()))
    const cleanSteps = steps.filter((s) => Object.values(s.text).some((v) => v.trim()) || s.images?.length)
    if (!Object.values(title).some((v) => v.trim())) { setMsg({ type: 'error', text: t('editor.needTitle') }); return }
    if (nextStatus === 'published' && (!cleanIngs.some((x) => !x.group) || !cleanSteps.length)) { setMsg({ type: 'error', text: t('editor.needContent') }); return }
    setBusy('save')
    try {
      const filledLangs = ['zh', 'en', 'ko'].filter((l) => title[l].trim())
      const row = {
        type: 'recipe', title, summary, cover_url: cover || null, status: nextStatus,
        ...(isAdmin ? { featured } : {}),
        source_lang: filledLangs.includes(lang) ? lang : filledLangs[0],
      }
      let itemId = id
      if (editing) {
        const { error } = await supabase.from('items').update(row).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('items').insert(row).select('id').single()
        if (error) throw error
        itemId = data.id
      }
      const details = {
        item_id: itemId,
        minutes: minutes === '' ? null : Number(minutes),
        difficulty, servings: Number(servings) || 1, cuisine: cuisine.trim() || null,
        ingredients: cleanIngs.map((x) => x.group ? { group: tri(x.name) } : ({
          amount: x.amount.trim(), unit: x.unit.trim(), name: tri(x.name),
          ...(x.buyMode === 'none' ? { buy: false } : x.buyMode === 'custom' && x.buyUrl.trim() ? { buy: { url: x.buyUrl.trim() } } : {}),
        })),
        steps: cleanSteps.map((s) => ({ text: tri(s.text), ...(s.images?.length ? { images: s.images } : {}), ...(s.start != null ? { start: s.start, end: s.end ?? null } : {}) })),
        ...(media.length || hasMediaCol.current ? { media } : {}),
      }
      const { error: dErr } = await supabase.from('recipe_details').upsert(details)
      if (dErr) throw dErr
      // 认不出来的食材 → 自动建进食材表（待整理），不影响保存
      if (ingIndex) {
        // 「A / B」可替换的食材拆开，各自判断、各自建页
        const SEP = /\s+\/\s+|\s*／\s*/
        const alts = cleanIngs.filter((x) => !x.group).flatMap((x) => {
          const n = tri(x.name)
          const parts = Object.fromEntries(['zh', 'en', 'ko'].map((l) => [l, String(n[l] || '').split(SEP).map((v) => v.trim()).filter(Boolean)]))
          const len = Math.max(1, ...Object.values(parts).map((a) => a.length))
          return Array.from({ length: len }, (_, k) => ({ name: Object.fromEntries(['zh', 'en', 'ko'].map((l) => [l, parts[l].length === len ? parts[l][k] : len === 1 ? (parts[l][0] || '') : ''])) }))
        })
        const unknown = alts.filter((x) => !lineIngredientIds(x, ingIndex).length)
        if (unknown.length) { try { if (await addNewIngredients(unknown, itemId)) resetIngredientIndex() } catch { /* ignore */ } }
      }
      // 「0糖0添加」现在用标签表示，分类跟着标签同步（使命页等还在用这个分类）
      const ns = allCats.find((c) => c.slug === 'no-sugar')
      const catIds = !ns || !allTags.length ? cats : tags.includes('no-sugar') ? [...new Set([...cats, ns.id])] : cats.filter((c) => c !== ns.id)
      await supabase.from('item_categories').delete().eq('item_id', itemId)
      if (allTags.length) {
        const keep = tags.filter((slug) => allTags.find((g) => g.slug === slug)?.kind !== 'diet')
        const final = [...new Set([...keep, ...suggested])]
        await setItemTags(itemId, allTags.filter((g) => final.includes(g.slug)).map((g) => g.id))
      }
      if (catIds.length) {
        const { error: cErr } = await supabase.from('item_categories').insert(catIds.map((c) => ({ item_id: itemId, category_id: c })))
        if (cErr) throw cErr
      }
      nav(`/recipes/${itemId}`)
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
      setBusy('')
    }
  }

  async function remove() {
    if (!window.confirm(t('editor.confirmDelete'))) return
    setBusy('save')
    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) { setMsg({ type: 'error', text: error.message }); setBusy(''); return }
    nav('/recipes')
  }

  if (authLoading || !session) return <main className="max-w-4xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!loaded) return <main className="max-w-4xl mx-auto px-4 py-16 text-muted">{msg?.text ?? t('common.loading')}</main>
  if (!canEdit) return <main className="max-w-4xl mx-auto px-4 py-16"><p className="card p-6">{t('editor.noPermission')}</p></main>

  const langName = (l) => LANGS.find((x) => x.code === l)?.label ?? l
  const mainVideoId = media.map((m) => (m.type === 'video' ? youtubeId(m.url) : null)).find(Boolean) || null
  const ph = (zh, en, ko) => ({ zh, en, ko })[lang]

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12 pb-32">
      <Link to={editing ? `/recipes/${id}` : '/recipes'} className="text-muted">← {t('editor.back')}</Link>
      <h1 className="font-serif text-[40px] sm:text-[56px] leading-tight mt-4">{editing ? t('editor.editTitle') : t('home.add')}</h1>

      {/* ✨ AI 写菜谱：写菜名或贴网址 → 生成提示词 → 去 AI → 粘贴回来一键填入 */}
      <section className="card p-5 sm:p-7 mt-6 grid gap-4">
        <h2 className="font-serif text-[24px] sm:text-[28px]">{t('ai.title')}</h2>
        <label className="grid gap-2">
          <span className="text-sm font-medium">{t('ai.inputLabel')}</span>
          <input className="input text-lg" value={ask} placeholder={t('ai.inputPh')} onChange={(e) => setAsk(e.target.value)} />
        </label>
        {page.state && (
          <p className={`text-[13px] ${page.state === 'ok' ? 'text-[#3F5A2E]' : 'text-muted'}`}>
            {page.state === 'reading' ? t('ai.pageReading') : page.state === 'ok' ? `✓ ${t('ai.pageOk').replace('{title}', page.data?.title || '')}` : t('ai.pageFail')}
          </p>
        )}
        <p className="text-[13px] text-muted">{t('ai.steps')}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary min-h-11 px-5" disabled={!ask.trim()}
            onClick={async () => { await navigator.clipboard.writeText(recipeCreatePrompt(ask, page.url === ask.trim() ? page.data : null)); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
            {copied ? t('ai.copied') : t('ai.copy')}
          </button>
          {AI_SITES.map((a) => <a key={a.name} href={a.url} target="_blank" rel="noopener" className="btn-outline min-h-11">{t('ai.open')} {a.name} ↗</a>)}
          {/^https?:\/\//i.test(ask.trim()) && !/youtube|youtu\.be|bilibili|vimeo/i.test(ask) && (
            <button type="button" className="min-h-11 px-3 text-sm text-muted underline" disabled={!!busy} onClick={importUrl}>{busy === 'import' ? t('imp.reading') : t('ai.readDirect')}</button>
          )}
        </div>
        <textarea className="input min-h-28 font-mono text-[13px]" value={imp.text} placeholder={t('ai.pastePh')}
          onChange={(e) => setImp({ ...imp, text: e.target.value })} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-outline min-h-11 px-5 border-primary/60" disabled={!imp.text.trim() || !!busy} onClick={importText}>{t('ai.fill')}</button>
          {filled && <span className="text-[14px] text-[#3F5A2E]">✓ {filled}</span>}
        </div>
        <div className="border-t border-line pt-4 grid gap-3">
          <span className="text-sm font-medium">🖼 {t('ai.coverTitle')}</span>
          <p className="text-[13px] text-muted">{t('ai.coverSteps')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-outline min-h-11 px-4 border-primary/60" disabled={!(title.zh || title.en || title.ko || ask.trim())}
              onClick={async () => {
                const dish = [title.zh, title.en].filter(Boolean).join(' / ') || title.ko || ask.trim()
                const names = ings.filter((x) => !x.group).map((x) => x.name.zh || x.name.en || x.name.ko)
                await navigator.clipboard.writeText(coverImagePrompt({ dish, ingredients: names })); setImgCopied(true); setTimeout(() => setImgCopied(false), 1500)
              }}>{imgCopied ? t('ai.copied') : t('ai.coverCopy')}</button>
            {IMAGE_AI_SITES.map((a) => <a key={a.name} href={a.url} target="_blank" rel="noopener" className="btn-outline min-h-11">{t('ai.open')} {a.name} ↗</a>)}
            <button type="button" className="btn-outline min-h-11" disabled={!!busy} onClick={() => coverRef2.current?.click()}>{busy === 'upload' ? t('common.loading') : t('ai.coverUpload')}</button>
            <input ref={coverRef2} type="file" accept="image/*" hidden onChange={(e) => { onCover(e.target.files?.[0]); e.target.value = '' }} />
            {cover && <img src={imgUrl(cover)} alt="" className="h-11 aspect-video object-cover rounded-md border border-line" />}
          </div>
          <input className="input text-[13px]" placeholder={t('ai.coverPaste')} value=""
            onPaste={(e) => { const f = imageFromClipboard(e); if (f) { e.preventDefault(); onCover(f) } }} onChange={() => {}} />
        </div>
      </section>

      <button type="button" onClick={() => setDetail((x) => !x)} aria-expanded={detail}
        className="mt-6 w-full card px-5 sm:px-7 py-4 flex items-center justify-between gap-3 text-left hover:border-primary/60">
        <span className="text-[17px] font-medium">{t('ai.detail')}</span>
        <span className="w-9 h-9 rounded-full border border-line grid place-items-center text-[22px] leading-none text-muted" aria-hidden>{detail ? '−' : '+'}</span>
      </button>

      {detail && <>
      {/* 语言切换：所有文字框都显示当前选的语言 */}
      <div className="sticky top-[76px] sm:top-[100px] z-30 -mx-4 sm:mx-0 mt-6 px-4 sm:px-4 py-3 bg-bg/95 backdrop-blur border-y sm:border sm:rounded-xl border-line flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted mr-1">{t('editor.writingIn')}</span>
        {['zh', 'en', 'ko'].map((l) => (
          <button key={l} type="button" onClick={() => setLang(l)}
            className={`min-h-10 px-3.5 rounded-full border text-sm ${lang === l ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>
            {langName(l)} <span className={lang === l ? 'opacity-70' : 'text-muted'}>{progress[l]}%</span>
          </button>
        ))}
        <button type="button" className="btn-outline min-h-10 text-sm ml-auto" disabled={!!busy} onClick={translate}>
          {busy === 'ai' ? t('editor.translating') : t('editor.aiTranslate')}
        </button>
      </div>
      <p className="mt-2 text-[13px] text-muted">{t('editor.langHint')}</p>

      {/* 基本信息 */}
      <section className="card p-5 sm:p-7 mt-6 grid gap-5">
        <Field label={`${t('editor.title')} · ${langName(lang)}`}>
          <input className="input text-lg" value={title[lang]} onChange={(e) => setTitle({ ...title, [lang]: e.target.value })}
            placeholder={ph('例如：快手薄饼披萨', 'e.g. Quick Tortilla Pizza', '예: 간단 토르티야 피자')} />
        </Field>
        <Field label={`${t('editor.summary')} · ${langName(lang)}`}>
          <textarea className="input min-h-20" value={summary[lang]} onChange={(e) => setSummary({ ...summary, [lang]: e.target.value })}
            placeholder={ph('一两句话介绍这道菜', 'One or two lines about this dish', '요리를 한두 줄로 소개해 주세요')} />
        </Field>

        <div className="grid gap-1.5">
          <span className="text-sm font-medium">{t('editor.cover')}</span>
          <div className="flex items-center gap-4">
            {cover
              ? <img src={imgUrl(cover)} alt="" className="w-40 aspect-[4/3] object-cover rounded-lg border border-line" />
              : <div className="w-40 aspect-[4/3] rounded-lg border border-dashed border-line grid place-items-center text-muted text-sm">16:9 / 4:3</div>}
            <div className="flex flex-col gap-2">
              <button type="button" className="btn-outline min-h-10 text-sm" disabled={!!busy} onClick={() => fileRef.current?.click()}>
                {busy === 'upload' ? t('common.loading') : cover ? t('editor.changeImage') : t('editor.uploadImage')}
              </button>
              {cover && <button type="button" className="text-sm text-muted underline" onClick={() => setCover('')}>{t('editor.removeImage')}</button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onCover(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-medium">{t('media.title')}</span>
          <span className="text-[13px] text-muted">{t('media.hint')}</span>
          {media.length > 0 && (
            <ul className="grid gap-2">
              {media.map((m, k) => {
                const v = m.type === 'video' ? parseVideo(m.url) : null
                const thumb = m.type === 'image' ? imgUrl(m.url) : v?.thumb
                return (
                  <li key={`${m.url}-${k}`} className="flex items-center gap-3 rounded-lg border border-line bg-bg p-2">
                    <div className="relative w-24 aspect-[16/9] rounded overflow-hidden bg-ink shrink-0 grid place-items-center text-white text-xs">
                      {thumb ? <img src={thumb} alt="" className="w-full h-full object-cover" /> : '▶'}
                    </div>
                    <span className="flex-1 min-w-0 text-sm">
                      <span className="block font-medium">{m.type === 'image' ? t('media.image') : `${t('media.video')} · ${v?.kind ?? ''}`}</span>
                      <span className="block truncate text-muted text-[13px]">{m.url}</span>
                    </span>
                    <button type="button" className="p-2" aria-label="up" onClick={() => setMedia((x) => move(x, k, -1))}><ArrowUpIcon /></button>
                    <button type="button" className="p-2" aria-label="down" onClick={() => setMedia((x) => move(x, k, 1))}><ArrowDownIcon /></button>
                    <button type="button" className="p-2 text-primary" aria-label="delete" onClick={() => setMedia((x) => x.filter((_, j) => j !== k))}><TrashIcon /></button>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-outline min-h-11 text-sm" disabled={!!busy} onClick={() => mediaRef.current?.click()}>
              {busy === 'media' ? t('common.loading') : t('media.addImages')}
            </button>
            <input ref={mediaRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onMediaFiles([...(e.target.files || [])]); e.target.value = '' }} />
            <div className="flex gap-2 flex-1 min-w-[260px]">
              <input className="input" type="url" inputMode="url" value={videoUrl} placeholder={t('media.videoPh')}
                onChange={(e) => setVideoUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (videoUrl.trim()) addVideo() } }} />
              <button type="button" className="btn-outline min-h-11 text-sm whitespace-nowrap" disabled={!videoUrl.trim()} onClick={addVideo}>{t('media.addVideo')}</button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label={t('editor.minutes')}><input className="input" type="number" min="0" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></Field>
          <Field label={t('editor.servings')}><input className="input" type="number" min="1" inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value)} /></Field>
          <Field label={t('editor.difficulty')}>
            <select className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              {['easy', 'medium', 'hard'].map((d) => <option key={d} value={d}>{t(`difficulty.${d}`)}</option>)}
            </select>
          </Field>
          <Field label={t('editor.cuisine')}><input className="input" value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="korean / italian" /></Field>
        </div>

        {isAdmin && (
          <label className="flex items-center gap-3 rounded-lg border border-line bg-bg px-4 py-3 cursor-pointer">
            <input type="checkbox" className="w-5 h-5 accent-[#CA4B20]" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
            <span><span className="font-medium">{t('editor.featured')}</span><span className="block text-[13px] text-muted">{t('editor.featuredHint')}</span></span>
          </label>
        )}

        {allCats.length > 0 && (
          <div className="grid gap-2">
            <span className="text-sm font-medium">{t('editor.categories')}</span>
            <div className="flex flex-wrap gap-2">
              {allCats.filter((c) => !(allTags.length && c.slug === 'no-sugar')).map((c) => {
                const on = cats.includes(c.id)
                return (
                  <button key={c.id} type="button" onClick={() => setCats(on ? cats.filter((x) => x !== c.id) : [...cats, c.id])}
                    className={`min-h-9 px-3 rounded-full border text-sm ${on ? 'bg-primary text-white border-primary' : 'border-line bg-card'}`}>{pick(c.name)}</button>
                )
              })}
            </div>
          </div>
        )}
        {allTags.length > 0 && <TagPicker allTags={allTags} tags={tags} setTags={setTags} suggested={suggested} />}
      </section>

      {/* 食材 */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-3xl">{t('recipe.ingredientList')}</h2>
            <p className="text-[13px] text-muted mt-1">{t('editor.ingHint')}</p>
          </div>
          <button type="button" className="btn-outline min-h-10 text-sm" onClick={() => setPaste(paste === null ? '' : null)}>{t('editor.pasteMany')}</button>
        </div>

        {paste !== null && (
          <div className="card p-4 mt-4 grid gap-3">
            <textarea className="input min-h-32 font-mono text-sm" autoFocus value={paste} onChange={(e) => setPaste(e.target.value)}
              placeholder={'10 pieces tortilla\n200 g pizza sauce\n1/2 tsp salt'} />
            <div className="flex gap-2 justify-end">
              <button type="button" className="btn-outline min-h-10 text-sm" onClick={() => setPaste(null)}>{t('editor.cancel')}</button>
              <button type="button" className="btn-primary min-h-10 text-sm" disabled={!paste.trim()} onClick={addPasted}>{t('editor.addLines')}</button>
            </div>
          </div>
        )}

        <ul className="mt-4 grid gap-3">
          {ings.map((x, i) => x.group ? (
            <li key={x.k} className="mt-3 first:mt-0 flex items-center gap-2 border-b-2 border-ink pb-2">
              <span className="text-[13px] text-muted shrink-0">{t('editor.group')}</span>
              <input className="input flex-1 font-serif text-xl !bg-transparent" value={x.name[lang]} onChange={(e) => setIng(x.k, { name: { ...x.name, [lang]: e.target.value } })}
                placeholder={`${ph('食材', 'Ingredients', '재료')} · ${langName(lang)}`} aria-label={t('editor.group')} />
              <button type="button" className="w-9 h-9 grid place-items-center text-muted" aria-label="Up" onClick={() => setIngs(move(ings, i, -1))}><ArrowUpIcon width={16} /></button>
              <button type="button" className="w-9 h-9 grid place-items-center text-muted" aria-label="Down" onClick={() => setIngs(move(ings, i, 1))}><ArrowDownIcon width={16} /></button>
              <button type="button" className="w-9 h-9 grid place-items-center text-muted hover:text-primary" aria-label="Delete" onClick={() => setIngs(ings.filter((y) => y.k !== x.k))}><TrashIcon width={16} /></button>
            </li>
          ) : (
            <li key={x.k} className="card p-3 sm:p-4">
              <div className="grid grid-cols-[4.5rem_4.5rem_minmax(0,1fr)] sm:grid-cols-[5.5rem_6rem_minmax(0,1fr)_auto] gap-2 items-center">
                <input className="input font-mono" value={x.amount} onChange={(e) => setIng(x.k, { amount: e.target.value })} placeholder={t('editor.amount')} aria-label={t('editor.amount')} />
                <input className="input" value={x.unit} onChange={(e) => setIng(x.k, { unit: e.target.value })} placeholder={t('editor.unit')} aria-label={t('editor.unit')} list="units" />
                <input className="input" value={x.name[lang]} onChange={(e) => setIng(x.k, { name: { ...x.name, [lang]: e.target.value } })}
                  placeholder={`${t('editor.ingName')} · ${langName(lang)}`} aria-label={t('editor.ingName')} />
                <div className="col-span-3 sm:col-span-1 flex items-center gap-1 justify-end">
                  <select className="input !min-h-9 !py-1 text-[13px] !w-auto" value={x.buyMode} onChange={(e) => setIng(x.k, { buyMode: e.target.value })} aria-label={t('editor.buyBtn')}>
                    <option value="auto">{t('editor.buyAuto')}</option>
                    <option value="custom">{t('editor.buyCustom')}</option>
                    <option value="none">{t('editor.buyNone')}</option>
                  </select>
                  <button type="button" className="w-9 h-9 grid place-items-center text-muted" aria-label="Up" onClick={() => setIngs(move(ings, i, -1))}><ArrowUpIcon width={16} /></button>
                  <button type="button" className="w-9 h-9 grid place-items-center text-muted" aria-label="Down" onClick={() => setIngs(move(ings, i, 1))}><ArrowDownIcon width={16} /></button>
                  <button type="button" className="w-9 h-9 grid place-items-center text-muted hover:text-primary" aria-label="Delete" onClick={() => setIngs(ings.filter((y) => y.k !== x.k))}><TrashIcon width={16} /></button>
                </div>
              </div>
              {['zh', 'en', 'ko'].filter((l) => l !== lang && x.name[l]).length > 0 && (
                <p className="mt-2 text-[13px] text-muted truncate">{['zh', 'en', 'ko'].filter((l) => l !== lang && x.name[l]).map((l) => x.name[l]).join(' · ')}</p>
              )}
              {x.buyMode === 'custom' && (
                <input className="input mt-2 text-sm" type="url" value={x.buyUrl} onChange={(e) => setIng(x.k, { buyUrl: e.target.value })}
                  placeholder="https://link.coupang.com/a/…" />
              )}
            </li>
          ))}
        </ul>
        <datalist id="units">{['g', 'kg', 'ml', 'L', 'tsp', 'tbsp', 'cup', 'pieces', 'sheets', 'cloves', '个', '片', '勺', '개', '장', '큰술', '작은술'].map((u) => <option key={u} value={u} />)}</datalist>
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" className="btn-outline min-h-10 text-sm" onClick={() => setIngs([...ings, newIng()])}><PlusIcon width={16} /> {t('editor.addIng')}</button>
          <button type="button" className="btn-outline min-h-10 text-sm" onClick={() => setIngs([...ings, newGroup()])}><PlusIcon width={16} /> {t('editor.addGroup')}</button>
        </div>
      </section>

      {/* 步骤 */}
      <section className="mt-10">
        <h2 className="font-serif text-3xl">{t('recipe.method')}</h2>
        <ol className="mt-4 grid gap-3">
          {steps.map((s, i) => (
            <li key={s.k} className="card p-3 sm:p-4 grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-2 items-start">
              <span className="font-serif text-2xl text-primary leading-[2.5rem] text-center">{i + 1}</span>
              <div>
                <textarea className="input min-h-24" value={s.text[lang]} onChange={(e) => setStep(s.k, e.target.value)}
                  placeholder={`${t('editor.stepPh')} · ${langName(lang)}`} />
                {['zh', 'en', 'ko'].filter((l) => l !== lang && s.text[l]).length > 0 && (
                  <p className="mt-1.5 text-[13px] text-muted line-clamp-2">{['zh', 'en', 'ko'].filter((l) => l !== lang && s.text[l]).map((l) => s.text[l]).join(' · ')}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StepImages images={s.images} userId={session.user.id} label={t('step.images')}
                    onChange={(images) => setSteps((xs) => xs.map((x) => (x.k === s.k ? { ...x, images } : x)))} />
                  <button type="button" onClick={() => setSegOpen(segOpen === s.k ? null : s.k)}
                    className={`h-9 px-3 rounded-lg border text-[13px] ${s.start != null ? 'border-primary/60 text-primary bg-white' : 'border-dashed border-line bg-card text-muted hover:bg-white'}`}>
                    🎬 {t('step.video')}{s.start != null ? ` ${Math.floor(s.start / 60)}:${String(s.start % 60).padStart(2, '0')}${s.end != null ? `–${Math.floor(s.end / 60)}:${String(s.end % 60).padStart(2, '0')}` : ''}` : ''}
                  </button>
                </div>
                {segOpen === s.k && (
                  <div className="mt-3">
                    {mainVideoId
                      ? <SegmentMarker videoId={mainVideoId} start={s.start} end={s.end} t={t}
                          onChange={(start, end) => setSteps((xs) => xs.map((x) => (x.k === s.k ? { ...x, start, end } : x)))} />
                      : <p className="text-[13px] text-muted rounded-lg border border-dashed border-line p-3">{t('step.needVideo')}</p>}
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <button type="button" className="w-9 h-9 grid place-items-center text-muted" aria-label="Up" onClick={() => setSteps(move(steps, i, -1))}><ArrowUpIcon width={16} /></button>
                <button type="button" className="w-9 h-9 grid place-items-center text-muted" aria-label="Down" onClick={() => setSteps(move(steps, i, 1))}><ArrowDownIcon width={16} /></button>
                <button type="button" className="w-9 h-9 grid place-items-center text-muted hover:text-primary" aria-label="Delete" onClick={() => setSteps(steps.filter((y) => y.k !== s.k))}><TrashIcon width={16} /></button>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="btn-outline min-h-10 text-sm mt-3" onClick={() => setSteps([...steps, newStep()])}><PlusIcon width={16} /> {t('editor.addStep')}</button>
      </section>

      </>}

      {/* 底部操作栏 */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-line shadow-[0_-8px_24px_rgba(32,25,20,.08)] px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center gap-2">
          {msg && <p className={`text-sm w-full sm:w-auto sm:flex-1 ${msg.type === 'error' ? 'text-primary' : 'text-muted'}`} role="status">{msg.text}</p>}
          {!msg && <p className="hidden sm:block flex-1 text-sm text-muted">{status === 'published' ? t('editor.isPublished') : t('editor.isDraft')}</p>}
          {editing && <button type="button" className="min-h-10 px-3 text-sm text-muted underline order-last sm:order-none w-full sm:w-auto" disabled={!!busy} onClick={remove}>{t('editor.delete')}</button>}
          <button type="button" className="btn-outline min-h-12 flex-1 sm:flex-none sm:min-h-11 sm:ml-auto" disabled={!!busy} onClick={() => save('draft')}>{t('editor.saveDraft')}</button>
          <button type="button" className="btn-primary min-h-12 flex-[2] sm:flex-none sm:min-h-11 sm:px-8 text-base font-semibold" disabled={!!busy} onClick={() => save('published')}>{busy === 'save' ? t('common.loading') : t('editor.publish')}</button>
        </div>
      </div>
    </main>
  )
}

// 标签：用餐场景（早餐 / 正餐 / 点心 / 饮品）手动选；饮食标签按食材自动识别，只显示不用点
function TagPicker({ allTags, tags, setTags, suggested }) {
  const { t, pick } = useI18n()
  const toggle = (slug) => setTags((x) => (x.includes(slug) ? x.filter((s) => s !== slug) : [...x, slug]))
  const diet = allTags.filter((g) => g.kind === 'diet' && suggested.includes(g.slug))
  return (
    <div className="grid gap-3">
      <span className="text-sm font-medium">{t('tags.title')}</span>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted w-16 shrink-0">{t('tags.meal')}</span>
        {allTags.filter((g) => g.kind === 'meal').map((g) => {
          const on = tags.includes(g.slug)
          return (
            <button key={g.id} type="button" onClick={() => toggle(g.slug)} aria-pressed={on}
              className={`min-h-9 px-3 rounded-full border text-sm ${on ? 'bg-primary text-white border-primary' : 'border-line bg-card'}`}>#{pick(g.name)}</button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted w-16 shrink-0">{t('tags.diet')}</span>
        {diet.length ? diet.map((g) => <span key={g.id} className="min-h-9 px-3 rounded-full bg-[#E4EADB] text-[#3F5A2E] text-sm inline-flex items-center">#{pick(g.name)}</span>)
          : <span className="text-sm text-muted">—</span>}
        <span className="w-full text-[12px] text-muted">{t('tags.auto')}</span>
      </div>
    </div>
  )
}
