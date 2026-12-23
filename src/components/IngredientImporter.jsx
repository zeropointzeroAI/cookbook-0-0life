import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { listAllNodes, listAllIngredients, upsertIngredients } from '../lib/api.js'
import { resetIngredientIndex } from '../lib/ingredients.js'
import { ingredientPrompt, extractJson, AI_SITES } from '../lib/prompts.js'

const THEMES = ['韩国常见蔬菜', '植物奶与替代品', '无糖调味料', '常见水果', '豆类和豆制品', '坚果和种子']
const ALLERGEN_ZH = { egg: '蛋', dairy: '奶', nuts: '坚果', peanut: '花生', gluten: '麸质', soy: '大豆', fish: '鱼', shellfish: '虾蟹贝', meat: '肉', honey: '蜂蜜', sesame: '芝麻' }

// 管理页：批量导入食材（写食材名 → 复制提示词给 AI → 粘贴结果 → 勾选导入）
export default function IngredientImporter() {
  const { pick } = useI18n()
  const [names, setNames] = useState('')
  const [theme, setTheme] = useState('')
  const [paste, setPaste] = useState('')
  const [nodes, setNodes] = useState([])
  const [ings, setIngs] = useState([])
  const [rows, setRows] = useState([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = () => Promise.all([listAllNodes(), listAllIngredients()]).then(([n, i]) => { setNodes(n); setIngs(i) }).catch((e) => setMsg(e.message))
  useEffect(() => { load() }, [])

  // 可以挂食材的类别：食物下面所有「有下一层」的节点
  const cats = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]))
    const hasKids = new Set(nodes.map((n) => n.parent_id))
    return nodes.filter((n) => n.domain === 'food' && n.parent_id && hasKids.has(n.id))
      .map((n) => { const p = byId.get(n.parent_id); return { ...n, label: `${p?.parent_id ? pick(p.name) + ' / ' : ''}${pick(n.name)}` } })
  }, [nodes, pick])
  const prompt = ingredientPrompt(names, theme || '（请先写食材名或选一个主题）', cats.map((c) => ({ slug: c.slug, label: c.label })))

  const read = () => {
    setMsg('')
    try {
      const arr = extractJson(paste)
      const list = (Array.isArray(arr) ? arr : [arr]).filter((x) => x && (x.name_key || x.name?.en))
      const keys = new Set(ings.map((i) => i.name_key))
      setRows(list.map((x) => {
        const key = String(x.name_key || x.name.en).toLowerCase().trim()
        const parent = cats.find((c) => c.slug === x.category) || null
        return { ...x, name_key: key, parent, exists: keys.has(key), on: !keys.has(key) }
      }))
      if (!list.length) setMsg('没有读到食材，请检查粘贴的内容。')
    } catch { setMsg('格式不对：请把 AI 回答里从 [ 到 ] 的整段粘贴进来。') }
  }

  const save = async () => {
    const pickRows = rows.filter((r) => r.on)
    if (!pickRows.length) return
    setBusy(true); setMsg('')
    try {
      await upsertIngredients(pickRows)
      resetIngredientIndex()
      setMsg(`已导入 ${pickRows.length} 个食材。照片可以在「待整理 → 食材分类」里补。`)
      setRows([]); setPaste(''); load()
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }

  const step = (n, title, children) => (
    <section className="flex gap-4 mt-8">
      <span className="w-9 h-9 shrink-0 rounded-full bg-ink text-white grid place-items-center font-serif">{n}</span>
      <div className="flex-1 min-w-0"><h3 className="text-[18px] font-medium mt-1">{title}</h3>{children}</div>
    </section>
  )
  const field = 'w-full rounded-xl border border-line bg-card px-4 py-3 text-[15px]'

  return (
    <div>
      {step(1, '写下要添加的食材', <>
        <p className="mt-1 text-sm text-muted">每行一个，或用逗号分开；也可以点一个主题，让 AI 帮你列清单。</p>
        <textarea rows={3} className={`${field} mt-3`} value={names} onChange={(e) => { setNames(e.target.value); setTheme('') }} placeholder="杏仁奶，燕麦奶，紫苏叶，魔芋，羽衣甘蓝" aria-label="食材名称" />
        <div className="mt-3 flex flex-wrap gap-2 items-center">
          <span className="text-sm text-muted">主题：</span>
          {THEMES.map((th) => (
            <button key={th} type="button" onClick={() => { setTheme(th); setNames('') }} aria-pressed={theme === th}
              className={`h-9 px-3 rounded-full border text-sm ${theme === th ? 'bg-ink text-white border-ink' : 'bg-card border-line'}`}>{th}</button>
          ))}
        </div>
      </>)}

      {step(2, '复制提示词，交给 AI', <>
        <pre className="mt-3 max-h-40 overflow-auto rounded-xl border border-line bg-card p-4 text-[12px] leading-relaxed text-muted whitespace-pre-wrap">{prompt}</pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-primary min-h-11" disabled={!names.trim() && !theme}
            onClick={async () => { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? '已复制 ✓' : '复制提示词'}</button>
          {AI_SITES.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noopener" className="btn-outline min-h-11">打开 {s.name} ↗</a>)}
        </div>
      </>)}

      {step(3, '粘贴结果，确认导入', <>
        <textarea rows={3} className={`${field} mt-3 border-dashed`} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="把 AI 的回答整段粘贴到这里" aria-label="粘贴 AI 结果" />
        <button type="button" className="btn-outline min-h-10 mt-2" disabled={!paste.trim()} onClick={read}>读取</button>
        {rows.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-card">
            <table className="w-full min-w-[720px] text-[14px]">
              <thead><tr className="text-left text-[12px] text-muted border-b border-line">
                <th className="p-3 w-10"><span className="sr-only">选择</span></th><th className="p-3">名称（中 / En / 한）</th><th className="p-3">类别</th><th className="p-3">过敏原</th><th className="p-3">状态</th>
              </tr></thead>
              <tbody>
                {rows.map((r, k) => (
                  <tr key={k} className="border-b border-line last:border-0">
                    <td className="p-3"><input type="checkbox" checked={r.on} aria-label={`选择 ${r.name?.zh}`} onChange={() => setRows(rows.map((x, j) => (j === k ? { ...x, on: !x.on } : x)))} className="w-4 h-4 accent-[#CA4B20]" /></td>
                    <th scope="row" className="p-3 font-medium text-left">{r.name?.zh}<span className="block font-normal text-[12px] text-muted">{r.name?.en} · {r.name?.ko}</span></th>
                    <td className="p-3">{r.parent ? r.parent.label : <span className="text-muted">不挂分类</span>}</td>
                    <td className="p-3">{(r.allergens ?? []).map((a) => ALLERGEN_ZH[a] || a).join('、') || '无'}</td>
                    <td className="p-3"><span className={`text-[12px] px-2 py-0.5 rounded-full ${r.exists ? 'bg-[#F1EEE8] text-muted' : 'bg-[#E4EADB] text-[#3F5A2E]'}`}>{r.exists ? '已存在 · 更新别名' : '新食材'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && (
          <div className="mt-3 flex justify-end">
            <button type="button" className="btn-primary min-h-11" disabled={busy || !rows.some((r) => r.on)} onClick={save}>
              {busy ? '导入中…' : `导入选中的 ${rows.filter((r) => r.on).length} 个食材`}
            </button>
          </div>
        )}
      </>)}
      {msg && <p className="mt-4 text-sm text-muted" role="status">{msg}</p>}
    </div>
  )
}
