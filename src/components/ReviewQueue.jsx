import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { listForReview, listAllNodes, listAllIngredients, deleteIngredient, missingLangs, listTags, setItemTags, addIngredientToLibrary, setIngredientReviewed } from '../lib/api.js'
import { loadIngredientIndex, lineIngredientIds, resetIngredientIndex } from '../lib/ingredients.js'
import { suggestDietTags } from '../lib/tagSuggest.js'
import { recipeFixPrompt, AI_SITES } from '../lib/prompts.js'

const LN = { zh: '中文', en: 'English', ko: '한국어' }

// 一道菜谱 / 一个产品缺什么
function itemIssues(it, index) {
  const out = []
  const miss = (label, o) => { const m = missingLangs(o); if (m.length) out.push(`${label}缺${m.map((l) => LN[l]).join('、')}`) }
  miss('标题', it.title)
  if (it.type === 'product') { if (it.summary && Object.keys(it.summary).length) miss('简介', it.summary); return out }
  const r = it.recipe || {}
  const lines = (r.ingredients ?? []).filter((l) => !(l && typeof l === 'object' && l.group))
  const langs = new Set()
  for (const l of lines) if (l && typeof l === 'object') missingLangs(l.name).forEach((x) => langs.add(x))
  if (langs.size) out.push(`食材缺${[...langs].map((l) => LN[l]).join('、')}`)
  const sl = new Set()
  for (const s of r.steps ?? []) missingLangs(typeof s.text === 'object' ? s.text : { zh: s.text }).forEach((x) => sl.add(x))
  if (sl.size) out.push(`步骤缺${[...sl].map((l) => LN[l]).join('、')}`)
  if (index && lines.length) {
    const miss2 = lines.filter((l) => !lineIngredientIds(l, index).length).length
    if (miss2) out.push(`${miss2} 行食材没关联食材库`)
  }
  return out
}

// 食材表里像整句话、带分量的「食材」
const junk = (i) => /[0-9：:（(]|适量|少许|\bor\b|\/|g$/.test(i.name_key) || i.name_key.length > 28

function Copy({ text, label }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" className="btn-outline min-h-9 text-sm" onClick={async () => { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500) }}>
      {ok ? '已复制 ✓' : label}
    </button>
  )
}

function FreshRow({ ing, cats, onDone, setMsg }) {
  const { pick } = useI18n()
  const [cat, setCat] = useState('')
  const [slug, setSlug] = useState('')
  const [busy, setBusy] = useState(false)
  const n = ing.name || {}
  const add = async () => {
    const parent = cats.find((c) => c.id === cat); if (!parent) return
    setBusy(true)
    try { setSlug(await addIngredientToLibrary(ing, parent)) } catch (e) { setMsg(e.message) }
    setBusy(false)
  }
  return (
    <li className="card px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="min-w-0 flex-1">
        <span className="font-medium">{pick(n) || ing.name_key}</span>
        <span className="ml-2 text-[13px] text-muted">{[n.zh, n.en, n.ko].filter(Boolean).join(' · ') || ing.name_key}</span>
        {ing.review && <span className="ml-2 text-[12px] px-2 py-0.5 rounded-full bg-[#F6E3D3] text-[#8E3F22]">来自菜谱</span>}
        {ing.source_item && <Link to={`/recipes/${ing.source_item}`} className="ml-2 text-[13px] underline text-muted">看菜谱</Link>}
      </span>
      {slug ? (
        <Link to={`/products/c/${slug}`} className="btn-primary min-h-9 text-sm">打开，填内容 →</Link>
      ) : (
        <>
          <select className="input !min-h-9 !py-1 !w-auto text-sm" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="分类">
            <option value="">选分类…</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button className="btn-primary min-h-9 text-sm" disabled={!cat || busy} onClick={add}>加入食材库</button>
          {<button className="btn-outline min-h-9 text-sm" onClick={async () => { await setIngredientReviewed(ing.id).catch((e) => setMsg(e.message)); onDone() }}>先不加</button>}
          <button className="btn-outline min-h-9 text-sm" onClick={async () => {
            if (!window.confirm(`删除「${pick(n) || ing.name_key}」？菜谱内容不受影响。`)) return
            try { await deleteIngredient(ing.id); onDone() } catch (e) { setMsg(e.message) }
          }}>不是食材，删除</button>
        </>
      )}
    </li>
  )
}

export default function ReviewQueue() {
  const { pick } = useI18n()
  const [tab, setTab] = useState('fresh')
  const [data, setData] = useState(null)
  const [msg, setMsg] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let live = true
    resetIngredientIndex()
    Promise.all([listForReview(), listAllNodes(), listAllIngredients(), loadIngredientIndex()])
      .then(([items, nodes, ings, index]) => live && setData({ items, nodes, ings, index }))
      .catch((e) => setMsg(e.message))
    return () => { live = false }
  }, [tick])

  const lists = useMemo(() => {
    if (!data) return null
    const withIssues = (type) => data.items.filter((i) => i.type === type).map((i) => ({ ...i, issues: itemIssues(i, data.index) })).filter((i) => i.issues.length)
    const nodes = data.nodes.map((n) => {
      const iss = []
      const m = missingLangs(n.name); if (m.length) iss.push(`名称缺${m.map((l) => LN[l]).join('、')}`)
      const leaf = !data.nodes.some((x) => x.parent_id === n.id)
      if (leaf && n.parent_id && n.domain === 'food' && !n.image_url) iss.push('没有照片')
      return { ...n, issues: iss }
    }).filter((n) => n.issues.length)
    const ings = data.ings.filter((i) => !i.merged_into && junk(i))
    // 新食材：标成待整理（review）、还没有食材库页面的食材
    const linked = new Set(data.nodes.map((n) => n.ingredient_id).filter(Boolean))
    const fresh = data.ings.filter((i) => !i.merged_into && !/[0-9：:]|适量|少许/.test(i.name_key) && i.review && !linked.has(i.id))
      .sort((a, b) => (b.review ? 1 : 0) - (a.review ? 1 : 0) || String(b.created_at || '').localeCompare(String(a.created_at || '')))
    return { recipe: withIssues('recipe'), product: withIssues('product'), node: nodes, ing: ings, fresh }
  }, [data])

  // 按食材重新计算所有菜谱的饮食标签
  const recompute = async () => {
    setMsg('正在重新计算…')
    try {
      const tags = await listTags()
      const diet = tags.filter((t) => t.kind === 'diet')
      const recipes = data.items.filter((i) => i.type === 'recipe')
      let n = 0
      for (const r of recipes) {
        const lines = (r.recipe?.ingredients ?? []).filter((l) => !(l && typeof l === 'object' && l.group))
        if (!lines.length) continue
        const want = suggestDietTags(lines, data.index, lines.map((l) => lineIngredientIds(l, data.index)))
        const cur = await import('../lib/supabase.js').then(({ supabase }) => supabase.from('item_tags').select('tag_id').eq('item_id', r.id))
        const keep = (cur.data ?? []).map((x) => x.tag_id).filter((id) => !diet.some((d) => d.id === id))
        await setItemTags(r.id, [...keep, ...diet.filter((d) => want.includes(d.slug)).map((d) => d.id)])
        n++
      }
      setMsg(`已重新计算 ${n} 道菜谱的饮食标签。`)
    } catch (e) { setMsg(e.message) }
  }

  if (!lists) return <p className="mt-4 text-muted">{msg || '加载中…'}</p>
  // 可以放食材的分类：食物里有下一层的节点（蔬菜 / 绿色 / 谷物 …）
  const hasKids = new Set(data.nodes.map((n) => n.parent_id))
  const byId = new Map(data.nodes.map((n) => [n.id, n]))
  const cats = data.nodes.filter((n) => n.domain === 'food' && n.parent_id && hasKids.has(n.id))
    .map((n) => { const p = byId.get(n.parent_id); return { ...n, label: `${p?.parent_id ? pick(p.name) + ' / ' : ''}${pick(n.name)}` } })
  const tabs = [['fresh', '新食材'], ['recipe', '菜谱'], ['product', '产品'], ['node', '食材分类'], ['ing', '食材表']]
  const row = 'card px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2'
  const chip = 'text-[13px] px-2 py-0.5 rounded-full bg-[#F6E3D3] text-[#8E3F22]'

  return (
    <div className="mt-4">
      <p className="text-[15px] text-muted">缺语言版本的菜谱和产品不会出现在公开列表里，补齐后自动公开。复制「补全提示词」粘贴给 AI，再把结果粘贴到编辑页的「一键导入」。</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`h-10 px-4 rounded-full border text-[15px] ${tab === k ? 'bg-ink text-white border-ink' : 'bg-card border-line'}`}>
            {label} <span className="ml-1 tabular-nums opacity-70">{lists[k].length}</span>
          </button>
        ))}
        <button className="btn-outline min-h-10 ml-auto text-sm" onClick={recompute}>按食材重新计算全部饮食标签</button>
      </div>
      {msg && <p className="mt-3 text-sm text-muted" role="status">{msg}</p>}

      <ul className="mt-4 grid gap-2">
        {tab === 'recipe' && lists.recipe.map((it) => (
          <li key={it.id} className={row}>
            <span className="font-medium min-w-0 flex-1">{pick(it.title) || '（无标题）'}{it.status === 'draft' && <span className="ml-2 text-xs text-muted">草稿</span>}</span>
            <span className="flex flex-wrap gap-1.5">{it.issues.map((x) => <span key={x} className={chip}>{x}</span>)}</span>
            <Copy text={recipeFixPrompt(it, it.issues)} label="复制补全提示词" />
            <Link to={`/recipes/${it.id}/edit`} className="btn-outline min-h-9 text-sm">编辑</Link>
          </li>
        ))}
        {tab === 'product' && lists.product.map((it) => (
          <li key={it.id} className={row}>
            <span className="font-medium min-w-0 flex-1">{pick(it.title) || '（无标题）'}</span>
            <span className="flex flex-wrap gap-1.5">{it.issues.map((x) => <span key={x} className={chip}>{x}</span>)}</span>
            <Link to={`/products/${it.id}/edit`} className="btn-outline min-h-9 text-sm">编辑</Link>
          </li>
        ))}
        {tab === 'node' && lists.node.map((n) => (
          <li key={n.id} className={row}>
            <span className="font-medium min-w-0 flex-1">{pick(n.name)} <span className="text-xs text-muted">{n.slug}</span></span>
            <span className="flex flex-wrap gap-1.5">{n.issues.map((x) => <span key={x} className={chip}>{x}</span>)}</span>
            <Link to={`/products/c/${n.slug}`} className="btn-outline min-h-9 text-sm">打开</Link>
          </li>
        ))}
        {tab === 'ing' && lists.ing.map((i) => (
          <li key={i.id} className={row}>
            <span className="min-w-0 flex-1 text-[15px]">{i.name_key}</span>
            <span className={chip}>像整句话，不像食材名</span>
            <button className="btn-outline min-h-9 text-sm" onClick={async () => {
              if (!window.confirm(`删除「${i.name_key}」？菜谱内容不受影响。`)) return
              try { await deleteIngredient(i.id); setTick((x) => x + 1) } catch (e) { setMsg(e.message) }
            }}>删除</button>
          </li>
        ))}
        {tab === 'fresh' && (
          <li className="text-[14px] text-muted px-1 pb-1">菜谱里出现、但食材库还没有页面的食材。选好分类点「加入食材库」，再点「打开」用 ✨ AI 写简介、加照片。</li>
        )}
        {tab === 'fresh' && lists.fresh.map((i) => <FreshRow key={i.id} ing={i} cats={cats} onDone={() => setTick((x) => x + 1)} setMsg={setMsg} />)}
        {lists[tab].length === 0 && <li className="card px-4 py-6 text-muted">这一类都整理好了。</li>}
      </ul>
      <p className="mt-3 text-[13px] text-muted">打开 AI：{AI_SITES.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noopener" className="underline mr-3">{s.name}</a>)}</p>
    </div>
  )
}
