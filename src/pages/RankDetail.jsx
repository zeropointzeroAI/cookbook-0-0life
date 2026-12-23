import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useI18n, LANGS } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { getRankNode, getIngredient, wikiEditNode, getNodeEditLog, revertNodeEdit, getRecipesUsingNames, listItems, updateRankNode, saveIngredientRanking, uploadImage, imgUrl, imgFromPaste, isCoupangBanner, BANNER_WARN, imageFromClipboard } from '../lib/api.js'
import { RichBlurb, BlurbField } from '../components/RichBlurb.jsx'
import { AI_SITES, blurbPrompt, productPrompt, extractJson } from '../lib/prompts.js'
import { supabase } from '../lib/supabase.js'
import { langOf, toNumber } from '../lib/importParse.js'
import { platformOf } from '../lib/ingredients.js'
import { spriteURL } from '../lib/sprites.js'
import { Price, RecipeCard } from '../components/Cards.jsx'
import { ArrowUpIcon, ArrowDownIcon, TrashIcon, PencilIcon } from '../components/Icons.jsx'

const Pixel = ({ icon, size = 56 }) => icon
  ? <img src={spriteURL(icon.split(',')[0])} alt="" width={size} height={size} style={{ imageRendering: 'pixelated' }} />
  : null

// 多个图标（大类）：和泡泡页一样排成 2×2，一个图标就单独居中
const PixelCluster = ({ icon, size = 88 }) => {
  const list = (icon || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 4)
  if (list.length < 2) return <Pixel icon={icon} size={size} />
  const s = Math.round(size * 0.62)
  return (
    <span className="grid grid-cols-2 gap-x-3 gap-y-2 place-items-center">
      {list.map((x) => <img key={x} src={spriteURL(x)} alt="" width={s} height={s} style={{ imageRendering: 'pixelated' }} />)}
    </span>
  )
}

// 圆形食材格：照片 → 像素图标；下面是名字和英文名
function Tile({ n }) {
  const { pick, lang } = useI18n()
  return (
    <Link to={`/products/c/${n.slug}`} className="group flex flex-col items-center gap-2 text-center">
      <span className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-[#F3F2EF] border border-line grid place-items-center transition-transform group-hover:scale-[1.04]">
        {n.image_url ? <img src={imgUrl(n.image_url)} alt="" loading="lazy" className="w-full h-full object-cover" /> : <Pixel icon={n.icon} size={48} />}
      </span>
      <span className="text-[15px] font-medium leading-tight">{pick(n.name)}</span>
      {lang !== 'en' && n.name?.en && <span className="-mt-1.5 text-[13px] text-muted leading-tight">{n.name.en}</span>}
    </Link>
  )
}

const ALLERGEN = { egg: ['蛋', 'Egg', '달걀'], dairy: ['奶', 'Dairy', '유제품'], nuts: ['坚果', 'Tree nuts', '견과류'], peanut: ['花生', 'Peanut', '땅콩'], gluten: ['麸质', 'Gluten', '글루텐'], soy: ['大豆', 'Soy', '대두'], fish: ['鱼', 'Fish', '생선'], shellfish: ['虾蟹贝', 'Shellfish', '갑각류·조개'], meat: ['肉', 'Meat', '고기'], honey: ['蜂蜜', 'Honey', '꿀'], sesame: ['芝麻', 'Sesame', '참깨'] }

// 排行里的一张产品卡：右上角是名次
function RankCard({ product, n }) {
  const { pick } = useI18n()
  return (
    <Link to={`/products/${product.id}`} className="group card p-2.5 sm:p-3 block min-w-0 hover:border-ink">
      <div className="relative aspect-square rounded-md overflow-hidden bg-white border border-line">
        {product.cover_url
          ? <img src={imgUrl(product.cover_url)} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          : <span className="absolute inset-0 grid place-items-center font-serif text-3xl text-muted bg-bg">{(product.product?.brand || pick(product.title)).slice(0, 2).toUpperCase()}</span>}
        <span className={`absolute top-1.5 right-1.5 min-w-7 h-7 px-1.5 rounded-full grid place-items-center text-[14px] font-medium tabular-nums ${n === 1 ? 'bg-primary text-white' : 'bg-card/95 text-ink border border-line'}`}>{n}</span>
      </div>
      {product.product?.brand && <p className="eyebrow !text-[11px] sm:!text-[12px] mt-2.5 truncate">{product.product.brand}</p>}
      <p className="mt-1 leading-snug line-clamp-2 text-[14px] sm:text-[15px]">{pick(product.title)}</p>
      <p className="mt-1 text-[14px] sm:text-[15px]"><Price product={product.product} /></p>
    </Link>
  )
}

// 管理员：照片 + 三语简介 + 排行（↑↓ 调名次、搜索加入、移除）
const TIP_KEYS = [['use', ['怎么用', 'How to Use', '활용법']], ['choose', ['怎么挑', 'How to Choose', '고르는 법']], ['store', ['怎么保存', 'How to Store', '보관법']]]

function TipFold({ title, text }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((x) => !x)} aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 py-3.5 text-left text-[17px] font-medium hover:text-primary">
        <span>{title}</span>
        <span className="w-8 h-8 rounded-full border border-line grid place-items-center text-[20px] leading-none text-muted" aria-hidden>{open ? '−' : '+'}</span>
      </button>
      {open && <RichBlurb text={text} className="pb-5 text-[16px] leading-relaxed text-ink/80" />}
    </div>
  )
}

// 复制提示词 → 打开 AI → 粘贴回复 → 一键填入
function AiFill({ prompt, onFill, hint }) {
  const [paste, setPaste] = useState('')
  const [copied, setCopied] = useState(false)
  const [msg, setMsg] = useState('')
  const field = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px]'
  return (
    <div className="rounded-lg border border-line bg-white/60 p-4 grid gap-3">
      <p className="text-[14px]">✨ AI 填写 <span className="text-muted">① 复制提示词 → ② 打开任一 AI 粘贴发送 → ③ 把回复整段粘贴到下面，点「一键填入」</span></p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={async () => { await navigator.clipboard.writeText(prompt()); setCopied(true); setTimeout(() => setCopied(false), 1500) }} className="h-10 px-4 rounded-lg bg-primary text-white text-[14px]">{copied ? '已复制 ✓' : '复制提示词'}</button>
        {AI_SITES.map((a) => <a key={a.name} href={a.url} target="_blank" rel="noopener" className="h-10 px-3 rounded-lg border border-line bg-white hover:bg-card text-[14px] inline-flex items-center">打开 {a.name} ↗</a>)}
      </div>
      <textarea rows={3} className={`${field} resize-y`} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={hint} />
      <div className="flex items-center gap-3">
        <button type="button" disabled={!paste.trim()} onClick={() => { try { onFill(extractJson(paste)); setPaste(''); setMsg('已填入 ✓ 可在「详细编辑」里检查') } catch { setMsg('没读到 JSON，请把 AI 回复的整段粘贴进来') } }}
          className="h-10 px-4 rounded-lg border border-primary/60 bg-white text-[14px] disabled:opacity-50">一键填入</button>
        {msg && <span className="text-[14px] text-muted">{msg}</span>}
      </div>
    </div>
  )
}

function AdminPanel({ node, ingredientId, ranking, onSaved, mode = 'info', path = [], leaf = true }) {
  const { t, pick } = useI18n()
  const { user, isAdmin } = useAuth()
  const [image, setImage] = useState(node.image_url || '')
  const [blurb, setBlurb] = useState(node.blurb || {})
  const hasTips = node.tips !== undefined // 数据库还没加 tips 栏位时不保存它
  const [tips, setTips] = useState(node.tips || {})
  const [list, setList] = useState(ranking.map((r) => r.product))
  const [all, setAll] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [detail, setDetail] = useState(false)
  const [np, setNp] = useState(null) // 新产品表单 { name, brand, price, url, image }
  const upNp = async (f) => { if (!f) return; setBusy(true); try { const u = await uploadImage(f, user.id, 'products'); setNp((x) => ({ ...x, image: u })) } catch (e) { setMsg(e.message) } finally { setBusy(false) } }
  const createProduct = async () => {
    const name = (np.name.trim() || np.title?.ko || np.title?.zh || np.title?.en || '').trim(); if (!name) return
    setBusy(true); setMsg('')
    try {
      const lg = langOf(name)
      const title = Object.fromEntries(Object.entries({ ...np.title, [lg]: np.title?.[lg] || name }).filter(([, v]) => v?.trim()).map(([k, v]) => [k, v.trim()]))
      const summary = Object.fromEntries(Object.entries(np.summary || {}).filter(([, v]) => v?.trim()).map(([k, v]) => [k, v.trim()]))
      const { data: item, error } = await supabase.from('items').insert({
        type: 'product', status: 'published', source_lang: lg, title, summary, cover_url: np.image.trim() || null,
      }).select('id, title, cover_url, status').single()
      if (error) throw error
      const url = np.url.trim()
      const { error: e2 } = await supabase.from('product_details').insert({
        item_id: item.id, price: toNumber(np.price), currency: 'KRW', brand: np.brand.trim() || null,
        affiliate_url: url || null, platform: url ? platformOf(url) : null, specs: np.pack?.trim() ? { package: np.pack.trim() } : {},
      })
      if (e2) throw e2
      const next = [...list, item]
      if (ingredientId) await saveIngredientRanking(ingredientId, next.map((p) => p.id))
      setList(next); setAll((a) => [...a, item]); setNp(null); setQ('')
      setMsg('已新建并加入排行 ✓'); onSaved()
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  const [paste, setPaste] = useState('')
  const [copied, setCopied] = useState(false)
  const [aiMsg, setAiMsg] = useState('')
  const copyPrompt = async () => { await navigator.clipboard.writeText(blurbPrompt(node, path, leaf, blurb, tips)); setCopied(true); setTimeout(() => setCopied(false), 1500) }
  const fillFromAi = () => {
    try {
      const j = extractJson(paste)
      const next = { ...blurb }
      ;['zh', 'en', 'ko'].forEach((l) => { if (typeof j[l] === 'string' && j[l].trim()) next[l] = j[l].replace(/\\n/g, '\n').trim() })
      const tri = (o) => (o && typeof o === 'object' ? Object.fromEntries(['zh', 'en', 'ko'].filter((l) => typeof o[l] === 'string').map((l) => [l, o[l].replace(/\\n/g, '\n').trim()])) : null)
      const nt = { ...tips }
      ;['use', 'choose', 'store'].forEach((k) => { const v = tri(j[k]); if (v && Object.values(v).some(Boolean)) nt[k] = { ...(nt[k] || {}), ...v } })
      setTips(nt)
      setBlurb(next); setPaste(''); setAiMsg('已填入 ✓ 检查一下再点「保存」')
    } catch { setAiMsg('没读到 JSON，请把 AI 回复的整段粘贴进来') }
  }
  useEffect(() => { if (mode === 'rank') listItems({ type: 'product', limit: 500, drafts: true }).then(setAll).catch(() => {}) }, [mode])

  const move = (k, d) => setList((a) => { const b = [...a]; const j = k + d; if (j < 0 || j >= b.length) return a; [b[k], b[j]] = [b[j], b[k]]; return b })
  const hits = q.trim() ? all.filter((p) => !list.some((x) => x.id === p.id) && JSON.stringify(p.title).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : []
  const upload = async (f) => { if (!f) return; setBusy(true); try { setImage(await uploadImage(f, user.id, 'categories')) } catch (e) { setMsg(e.message) } finally { setBusy(false) } }
  const save = async () => {
    setBusy(true); setMsg('')
    try {
      if (mode === 'info') {
        const patch = { image_url: image || null, blurb, ...(hasTips ? { tips } : {}) }
        if (!leaf) await updateRankNode(node.id, patch) // 分类页：管理员直接改
        else {
          try { await wikiEditNode(node.id, { ...patch, tips: hasTips ? tips : node.tips }) }
          catch (e) { if (isAdmin && /wiki_edit_node|PGRST202|schema cache/i.test(e.message || e.code || '')) await updateRankNode(node.id, patch); else throw e }
        }
      }
      if (mode === 'rank' && ingredientId) await saveIngredientRanking(ingredientId, list.map((p) => p.id))
      setMsg(t('cat.saved')); onSaved()
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  const field = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-[15px]'
  return (
    <section className="mt-8 rounded-xl border border-primary/40 bg-primary/5 p-5 grid gap-5">
      <div>
        <p className="text-[17px] font-medium">{mode === 'rank' ? t('hub.order') : leaf ? t('wiki.title') : t('hub.admin')}</p>
        {mode === 'info' && leaf && <p className="mt-1 text-[14px] text-muted">{t('wiki.hint')}</p>}
      </div>
      {mode === 'info' && <>
      <div className="grid gap-2">
        <label className="justify-self-start min-h-11 px-4 rounded-lg border border-line bg-card hover:bg-white text-[15px] inline-flex items-center cursor-pointer">{t('hub.upload')}<input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} /></label>
        <span className="text-[15px]">{t('hub.photo')}</span>
        <div className="flex flex-wrap gap-2">
          {image && <img src={imgUrl(image)} alt="" className="w-11 h-11 rounded-full object-cover border border-line shrink-0" />}
          <input className={`${field} flex-1 min-w-[220px]`} value={image} onChange={(e) => setImage(e.target.value.trim())} placeholder="https://images.pexels.com/…" />
        </div>
      </div>
      <div className="grid gap-2">
        <span className="text-[15px]">✨ AI 写简介{leaf ? ' / 怎么用 / 怎么挑 / 怎么保存' : ''}</span>
        {(
          <div className="rounded-lg border border-line bg-card p-4 grid gap-3">
            <p className="text-[14px] text-muted">① 复制提示词 → ② 打开任一 AI 粘贴发送 → ③ 把 AI 的回复整段粘贴到下面，点「一键填入」</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copyPrompt} className="h-10 px-4 rounded-lg bg-primary text-white text-[14px]">{copied ? '已复制 ✓' : '复制提示词'}</button>
              {AI_SITES.map((a) => <a key={a.name} href={a.url} target="_blank" rel="noopener" className="h-10 px-3 rounded-lg border border-line bg-white hover:bg-card text-[14px] inline-flex items-center">打开 {a.name} ↗</a>)}
            </div>
            <textarea rows={4} className={`${field} resize-y`} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder='粘贴 AI 的回复，例如 {"zh": "…", "en": "…", "ko": "…"}' />
            <div className="flex items-center gap-3">
              <button type="button" disabled={!paste.trim()} onClick={fillFromAi} className="h-10 px-4 rounded-lg border border-primary/60 bg-white text-[14px] disabled:opacity-50">一键填入</button>
              {aiMsg && <span className="text-[14px] text-muted">{aiMsg}</span>}
            </div>
          </div>
        )}
      </div>
      <button type="button" onClick={() => setDetail((x) => !x)} aria-expanded={detail}
        className="flex items-center justify-between gap-3 py-2 border-t border-line text-left text-[15px] hover:text-primary">
        <span>详细编辑（手动修改每种语言的内容）</span>
        <span className="w-8 h-8 rounded-full border border-line grid place-items-center text-[20px] leading-none text-muted" aria-hidden>{detail ? '−' : '+'}</span>
      </button>
      {detail && <>
      <div className="grid gap-2">
        <span className="text-[15px]">{t('hub.blurb')}</span>
        {LANGS.map(({ code: l, label }) => (
          <BlurbField key={l} className={field} userId={user?.id} value={blurb[l] || ''} placeholder={label} onChange={(v) => setBlurb((b) => ({ ...b, [l]: v }))} />
        ))}
      </div>
      {leaf && hasTips && TIP_KEYS.map(([k, names]) => (
        <div key={k} className="grid gap-2">
          <span className="text-[15px]">{names[0]}（中 / 英 / 韩，可留空，留空就不显示）</span>
          {LANGS.map(({ code: l, label }) => (
            <BlurbField key={l} className={field} userId={user?.id} value={tips[k]?.[l] || ''} placeholder={label}
              onChange={(v) => setTips((x) => ({ ...x, [k]: { ...(x[k] || {}), [l]: v } }))} />
          ))}
        </div>
      ))}
      {leaf && !hasTips && <p className="text-[14px] text-muted">要启用「怎么用 / 怎么挑 / 怎么保存」，请先在 Supabase 跑 0012_node_tips.sql。</p>}
      </>}
      </>}
      {mode === 'rank' && (ingredientId ? (
        <div className="grid gap-2">
          <ol className="card divide-y divide-line">
            {list.map((p, k) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-6 text-center font-medium tabular-nums">{k + 1}</span>
                <span className="flex-1 min-w-0 truncate text-[15px]">{pick(p.title)}</span>
                <button className="btn-outline px-2.5" aria-label="Up" onClick={() => move(k, -1)}><ArrowUpIcon /></button>
                <button className="btn-outline px-2.5" aria-label="Down" onClick={() => move(k, 1)}><ArrowDownIcon /></button>
                <button className="btn-outline px-2.5" aria-label="Remove" onClick={() => setList(list.filter((x) => x.id !== p.id))}><TrashIcon /></button>
              </li>
            ))}
            {!list.length && <li className="px-3 py-3 text-muted text-[15px]">{t('ingredient.none')}</li>}
          </ol>
          <div className="flex flex-wrap gap-2">
            <input className={`${field} flex-1 min-w-[220px]`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('hub.search')} />
            <button type="button" onClick={() => setNp(np ? null : { name: q.trim(), brand: '', price: '', url: '', image: '' })}
              className="min-h-11 px-4 rounded-lg border border-primary/60 bg-card hover:bg-white text-[15px]">{np ? '取消' : '+ 添加新产品'}</button>
          </div>
          {np && (
            <div className="rounded-lg border border-line bg-card p-4 grid gap-2">
              <p className="text-[14px] text-muted">网站里还没有的产品，在这里新建，建好自动加入排行。只要贴上购买链接，其余交给 AI 填写。</p>
              <input className={field} value={np.url} onChange={(e) => setNp({ ...np, url: e.target.value })} placeholder="购买链接（你的 Coupang Partners 链接）" />
              <AiFill prompt={() => productPrompt({ name: np.name, url: np.url, ingredient: pick(node.name) })} hint='粘贴 AI 的回复，例如 {"title": {…}, "brand": "…", …}'
                onFill={(j) => setNp((x) => ({ ...x,
                  title: { ...(x.title || {}), ...(j.title || {}) }, summary: { ...(x.summary || {}), ...(j.summary || {}) },
                  brand: j.brand || x.brand, pack: j.package || x.pack,
                  price: j.price != null && j.price !== '' ? String(j.price) : x.price, image: (typeof j.image === 'string' && j.image.trim()) || x.image }))} />
              <button type="button" onClick={() => setNp((x) => ({ ...x, open: !x.open }))} aria-expanded={!!np.open}
                className="flex items-center justify-between gap-3 py-2 border-t border-line text-left text-[15px] hover:text-primary">
                <span>详细编辑（名称、品牌、规格、价格、图片、简介）</span>
                <span className="w-8 h-8 rounded-full border border-line grid place-items-center text-[20px] leading-none text-muted" aria-hidden>{np.open ? '−' : '+'}</span>
              </button>
              {np.open && (
                <div className="grid gap-2">
                  {LANGS.map(({ code: l, label }) => <input key={'t' + l} className={field} value={np.title?.[l] || ''} onChange={(e) => setNp((x) => ({ ...x, title: { ...(x.title || {}), [l]: e.target.value } }))} placeholder={`名称 · ${label}`} />)}
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input className={field} value={np.brand} onChange={(e) => setNp({ ...np, brand: e.target.value })} placeholder="品牌" />
                    <input className={field} value={np.pack || ''} onChange={(e) => setNp({ ...np, pack: e.target.value })} placeholder="规格（如 1kg）" />
                    <input className={field} value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} placeholder="价格（₩）" inputMode="numeric" />
                    <div className="flex gap-2 items-center sm:col-span-2">
                      {np.image.trim() && <img src={imgUrl(np.image.trim())} alt="" className="w-11 h-11 rounded-lg object-cover border border-line shrink-0" />}
                      <label className="shrink-0 min-h-11 px-4 rounded-lg border border-line bg-white hover:bg-card text-[15px] inline-flex items-center cursor-pointer">{busy ? '上传中…' : '上传照片'}
                        <input type="file" accept="image/*" hidden onChange={(e) => { upNp(e.target.files?.[0]); e.target.value = '' }} /></label>
                      <input className={field} value={np.image} onChange={(e) => setNp({ ...np, image: imgFromPaste(e.target.value) })}
                        onPaste={(e) => { const f = imageFromClipboard(e); if (f) { e.preventDefault(); upNp(f) } }}
                        placeholder="截图后点这里 Ctrl+V 直接上传，或贴图片网址" />
                    </div>
                    {isCoupangBanner(np.image) && <p className="sm:col-span-2 text-[14px] text-[#8E3F22]">{BANNER_WARN}</p>}
                  </div>
                  {LANGS.map(({ code: l, label }) => <textarea key={'s' + l} rows={2} className={`${field} resize-y`} value={np.summary?.[l] || ''} onChange={(e) => setNp((x) => ({ ...x, summary: { ...(x.summary || {}), [l]: e.target.value } }))} placeholder={`简介 · ${label}`} />)}
                </div>
              )}
              <button type="button" disabled={busy || !(np.name.trim() || Object.values(np.title || {}).some((v) => v?.trim()))} onClick={createProduct} className="justify-self-start min-h-11 px-5 rounded-lg bg-primary text-white text-[15px] disabled:opacity-50">新建并加入排行</button>
            </div>
          )}
          {hits.length > 0 && (
            <ul className="card divide-y divide-line">
              {hits.map((p) => (
                <li key={p.id}><button type="button" className="w-full text-left px-3 py-2 hover:bg-white text-[15px]" onClick={() => { setList([...list, p]); setQ('') }}>+ {pick(p.title)}</button></li>
              ))}
            </ul>
          )}
        </div>
      ) : <p className="text-muted text-[15px]">{t('hub.noIngredient')}</p>)}
      <div className="flex items-center gap-3">
        <button disabled={busy} onClick={save} className="min-h-11 px-5 rounded-lg bg-primary text-white text-[15px] disabled:opacity-50">{t('cat.save')}</button>
        {msg && <span className="text-[15px] text-muted">{msg}</span>}
      </div>
    </section>
  )
}

// Wiki 编辑记录：显示最近编辑的人；点开看全部，管理员可以恢复到某次编辑之前
function EditLog({ nodeId, tick, onReverted }) {
  const { t, lang } = useI18n()
  const { isAdmin } = useAuth()
  const log = useAsync(() => getNodeEditLog(nodeId), [nodeId, tick])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null)
  const rows = log.data || []
  if (!rows.length) return null
  const fmt = (iso) => new Date(iso).toLocaleDateString(lang === 'zh' ? 'zh-CN' : lang, { year: 'numeric', month: 'short', day: 'numeric' })
  const who = (r) => r.display_name || t('wiki.someone')
  const what = (r) => {
    const b = r.before || {}, a = r.after || {}, out = []
    if ((b.image_url || '') !== (a.image_url || '')) out.push(t('wiki.fPhoto'))
    if (JSON.stringify(b.blurb || {}) !== JSON.stringify(a.blurb || {})) out.push(t('wiki.fBlurb'))
    if (JSON.stringify(b.tips || {}) !== JSON.stringify(a.tips || {})) out.push(t('wiki.fTips'))
    return out.join(' · ')
  }
  const revert = async (r) => {
    if (!window.confirm(t('wiki.revertAsk'))) return
    setBusy(r.id)
    try { await revertNodeEdit(r.id); onReverted() } catch (e) { window.alert(e.message) } finally { setBusy(null) }
  }
  return (
    <div className="text-[14px] text-muted">
      <button onClick={() => setOpen((x) => !x)} className="hover:text-ink underline-offset-4 hover:underline">
        {t('wiki.last').replace('{who}', who(rows[0])).replace('{date}', fmt(rows[0].created_at))} · {t('wiki.history').replace('{n}', rows.length)}
      </button>
      {open && (
        <ol className="mt-3 card divide-y divide-line max-w-xl text-ink">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="flex-1 min-w-0">
                <span className="block text-[15px]">{who(r)} <span className="text-muted">· {fmt(r.created_at)}</span></span>
                <span className="block text-[13px] text-muted">{what(r) || t('wiki.fNone')}{r.reverted ? ` · ${t('wiki.reverted')}` : ''}</span>
              </span>
              {isAdmin && !r.reverted && <button disabled={busy === r.id} onClick={() => revert(r)} className="h-9 px-3 rounded-lg border border-line bg-white hover:bg-card text-[13px] disabled:opacity-50">{t('wiki.revert')}</button>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

// 食材 / 用品页（排版 B）：圆形照片 + 路径 + 简介，下面是商品排行卡片，再下面是用到它的菜谱
export default function RankDetail() {
  const { slug } = useParams()
  const { t, pick, lang } = useI18n()
  const { isAdmin, user } = useAuth()
  const [tick, setTick] = useState(0)
  const [editing, setEditing] = useState(null) // null | 'info' | 'rank'
  const [tab, setTab] = useState('all')
  const d = useAsync(() => getRankNode(slug), [slug, tick])
  const node = d.data?.node
  const ing = useAsync(() => (node?.ingredient_id ? getIngredient(node.ingredient_id) : Promise.resolve(null)), [node?.ingredient_id, tick])
  const leaf = node && !d.data.children.length
  const recipes = useAsync(() => (leaf && node.domain === 'food' ? getRecipesUsingNames([node.name?.en, node.name?.zh, node.name?.ko]) : Promise.resolve([])), [node?.id])

  if (d.loading && !d.data) return <main className="max-w-5xl mx-auto px-4 py-16 text-muted">{t('common.loading')}</main>
  if (!node) return <main className="max-w-5xl mx-auto px-4 py-16"><p className="card p-6">{t('rank.notFound')}</p></main>
  const { path, children, grand = [], rankings: inRankings = [] } = d.data
  const groups = children.map((c) => ({ ...c, items: grand.filter((g) => g.parent_id === c.id) }))
  const grouped = groups.some((g) => g.items.length)
  const ingInfo = ing.data?.ingredient
  const L = lang === 'en' ? 1 : lang === 'ko' ? 2 : 0
  const parent = path[path.length - 1]
  const ranking = [...(ing.data?.ranking ?? [])].filter((r) => r.product.status !== 'draft' || isAdmin).sort((a, b) => a.position - b.position)
  // 照片：自己的照片 → 食材库的照片 → 用品类用第一名产品的图 → 像素图标
  const photo = node.image_url || ing.data?.ingredient?.image_url || (node.domain !== 'food' && ranking[0]?.product.cover_url) || null
  const blurb = pick(node.blurb) || ing.data?.ingredient?.description || ''
  const en = lang !== 'en' && node.name?.en
  const domainRoot = path[0]
  const canEdit = isAdmin || (!!user && leaf)

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-14">
      <nav className="eyebrow flex flex-wrap gap-x-1.5" aria-label="breadcrumb">
        <Link to="/products" className="hover:underline">{t('list.products')}</Link>
        {path.map((p, k) => (
          <span key={p.id}> › <Link to={k === 0 ? `/products/map/${p.domain}` : `/products/c/${p.slug}`} className="hover:underline">{pick(p.name)}</Link></span>
        ))}
      </nav>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-10">
        <span className="w-36 h-36 sm:w-56 sm:h-56 shrink-0 rounded-full overflow-hidden bg-[#F3F2EF] border border-line grid place-items-center">
          {photo ? <img src={imgUrl(photo)} alt="" className="w-full h-full object-cover" /> : <PixelCluster icon={node.icon} size={88} />}
        </span>
        <div className="min-w-0">
          {leaf && parent && path.length > 1
            ? <Link to={`/products/c/${parent.slug}`} className="eyebrow block hover:underline">{`${parent.name?.en ?? ''}${parent.name?.en && lang !== 'en' ? ' · ' : ''}${lang !== 'en' ? pick(parent.name) : ''}`}</Link>
            : <p className="eyebrow">{node.name?.en}</p>}
          <h1 className="font-serif text-[44px] sm:text-[60px] leading-none mt-2">{pick(node.name)}</h1>
          {leaf && <p className="mt-3 text-muted text-lg">{[node.name?.en, lang !== 'ko' && node.name?.ko].filter((x) => x && x !== pick(node.name)).join(' · ')}</p>}
          {blurb && (
            <RichBlurb text={blurb} className={`mt-4 leading-relaxed text-ink/80 max-w-2xl ${leaf ? 'text-[17px]' : 'font-serif italic text-[18px] text-muted'}`} />
          )}
          {leaf && TIP_KEYS.some(([k]) => pick(node.tips?.[k])?.trim()) && (
            <div className="mt-6 max-w-2xl border-t border-line">
              {TIP_KEYS.filter(([k]) => pick(node.tips?.[k])?.trim()).map(([k, names]) => <TipFold key={k} title={names[L]} text={pick(node.tips[k])} />)}
            </div>
          )}
          {leaf && ingInfo && (ingInfo.allergens || ingInfo.aliases?.length > 0) && (
            <div className="mt-5 flex flex-wrap gap-2 text-[14px]">
              {ingInfo.allergens && (ingInfo.allergens.length
                ? ingInfo.allergens.map((a) => <span key={a} className="h-8 px-3 rounded-full bg-[#F6E3D3] text-[#8E3F22] inline-flex items-center">{t('ing.contains')} {ALLERGEN[a]?.[L] ?? a}</span>)
                : <span className="h-8 px-3 rounded-full bg-[#E4EADB] text-[#3F5A2E] inline-flex items-center">✓ {t('ing.noAllergen')}</span>)}
              {ingInfo.aliases?.length > 0 && <span className="h-8 px-3 rounded-full border border-line text-muted inline-flex items-center">{t('ing.aliases')}：{ingInfo.aliases.slice(0, 4).join(' · ')}</span>}
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            {canEdit && <button onClick={() => setEditing((x) => (x === 'info' ? null : 'info'))} className="min-h-10 px-4 rounded-lg border border-primary/60 bg-card hover:bg-white text-[15px] inline-flex items-center gap-2"><PencilIcon />{editing === 'info' ? (leaf ? t('wiki.close') : t('ra.done')) : leaf ? t('wiki.edit') : t('hub.edit')}</button>}
            {!user && leaf && <Link to="/login" className="min-h-10 px-4 rounded-lg border border-line bg-card hover:bg-white text-[15px] inline-flex items-center gap-2"><PencilIcon />{t('wiki.login')}</Link>}
            {leaf && <EditLog nodeId={node.id} tick={tick} onReverted={() => setTick((x) => x + 1)} />}
          </div>
        </div>
      </div>

      {editing === 'info' && canEdit && !ing.loading && (
        <AdminPanel key={node.id + tick} mode="info" path={path} leaf={leaf} node={node} ingredientId={node.ingredient_id} ranking={ranking} onSaved={() => { setTick((x) => x + 1); setEditing(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
      )}

      {children.length > 0 && (
        <section className="mt-12">
          {grouped && (
            <nav className="flex flex-wrap gap-2" aria-label={t('rank.inside')}>
              {[{ id: 'all', name: null }, ...groups.filter((g) => g.items.length)].map((g) => (
                <button key={g.id} onClick={() => setTab(g.id)} aria-pressed={tab === g.id}
                  className={`h-10 px-4 rounded-full border text-[15px] ${tab === g.id ? 'bg-ink text-white border-ink' : 'bg-card border-line'}`}>{g.name ? pick(g.name) : t('cat.all')}</button>
              ))}
            </nav>
          )}
          {grouped ? groups.filter((g) => g.items.length && (tab === 'all' || tab === g.id)).map((g) => (
            <div key={g.id} className="mt-12">
              <div className="flex items-baseline gap-3 border-b border-line pb-3">
                <h2 className="font-serif text-[28px]"><Link to={`/products/c/${g.slug}`} className="hover:text-primary">{pick(g.name)}</Link></h2>
                {lang !== 'en' && <span className="text-sm text-muted">{g.name?.en}</span>}
              </div>
              <div className="mt-7 grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-4 gap-y-8">
                {g.items.map((n) => <Tile key={n.id} n={n} />)}
              </div>
            </div>
          )) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-4 gap-y-8">
              {children.map((n) => <Tile key={n.id} n={n} />)}
            </div>
          )}
          {grouped && tab === 'all' && groups.some((g) => !g.items.length) && (
            <div className="mt-12 grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-4 gap-y-8 border-t border-line pt-8">
              {groups.filter((g) => !g.items.length).map((n) => <Tile key={n.id} n={n} />)}
            </div>
          )}
        </section>
      )}

      {leaf && (
        <>
          <section className="mt-12">
            <div className="flex items-center gap-3">
              <h2 className="font-serif text-3xl">{t('rank.products')}</h2>
              {isAdmin && (
                <button onClick={() => setEditing((x) => (x === 'rank' ? null : 'rank'))} aria-label={t('hub.order')} title={t('hub.order')}
                  className={`w-10 h-10 rounded-full border grid place-items-center ${editing === 'rank' ? 'bg-ink text-white border-ink' : 'border-primary/60 bg-card hover:bg-white text-primary'}`}>
                  <PencilIcon width={18} height={18} />
                </button>
              )}
            </div>
            {editing === 'rank' && isAdmin && !ing.loading && (
              <AdminPanel key={node.id + tick + 'r'} mode="rank" node={node} ingredientId={node.ingredient_id} ranking={ranking} onSaved={() => { setTick((x) => x + 1); setEditing(null) }} />
            )}
            {ing.loading ? <p className="mt-6 text-muted">{t('common.loading')}</p>
              : ranking.length ? (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {ranking.map((r, k) => <RankCard key={r.product.id} product={r.product} n={k + 1} />)}
                </div>
              ) : <p className="mt-6 text-muted">{t('ingredient.none')}</p>}
          </section>
          {domainRoot?.domain === 'food' || node.domain === 'food' ? (
            <section className="mt-14">
              <h2 className="font-serif text-3xl">{t('rank.recipes')}</h2>
              {recipes.loading ? <p className="mt-6 text-muted">{t('common.loading')}</p>
                : recipes.data?.length ? (
                  <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                    {recipes.data.map((r) => <RecipeCard key={r.id} item={r} />)}
                  </div>
                ) : <p className="mt-6 text-muted">{t('rank.noRecipes')}</p>}
            </section>
          ) : null}
        </>
      )}

      {inRankings.length > 0 && (
        <section className="mt-14">
          <h2 className="font-serif text-3xl border-b border-line pb-3">{leaf ? t('ing.inRankings') : t('ing.relatedRankings')}</h2>
          <ul>
            {inRankings.map((r) => (
              <li key={r.id}>
                <Link to={`/products/top/${r.id}`} className="flex justify-between gap-4 py-4 border-b border-line text-[17px] hover:text-primary">
                  <span>{pick(r.title)}</span><span className="text-muted">{r.rank ? `#${r.rank} ` : ''}→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
