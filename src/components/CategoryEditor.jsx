import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useI18n } from '../lib/i18n.jsx'
import { spriteURL } from '../lib/sprites.js'
import { ArrowUpIcon, ArrowDownIcon, TrashIcon, PlusIcon } from './Icons.jsx'

const DOMAINS = ['food', 'tools', 'beauty']
const Pixel = ({ icon, size = 24 }) => (icon ? <img src={spriteURL(icon.split(',')[0].trim())} alt="" width={size} height={size} style={{ imageRendering: 'pixelated' }} /> : <span style={{ width: size, height: size }} className="inline-block rounded bg-bg" />)

// 管理后台：排行榜分类树（增删、改名、排序、图标、隐藏、关联食材）
export default function CategoryEditor() {
  const { t, pick } = useI18n()
  const [rows, setRows] = useState(null)
  const [ings, setIngs] = useState([])
  const [domain, setDomain] = useState('food')
  const [open, setOpen] = useState(() => new Set())
  const [editing, setEditing] = useState(null) // { id, name, icon, is_hidden, ingredient_id }
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const [n, i] = await Promise.all([
      supabase.from('ranking_nodes').select('id, parent_id, domain, slug, name, icon, position, is_hidden, soon, ingredient_id').order('position'),
      supabase.from('ingredients').select('id, name_key, name').is('merged_into', null).order('name_key'),
    ])
    if (n.error) throw n.error
    setRows(n.data); setIngs(i.data ?? [])
  }
  useEffect(() => { load().catch((e) => setMsg(e.message)) }, [])

  const kids = useMemo(() => {
    const m = new Map()
    for (const r of rows ?? []) { const k = r.parent_id ?? 'root'; if (!m.has(k)) m.set(k, []); m.get(k).push(r) }
    for (const a of m.values()) a.sort((x, y) => x.position - y.position)
    return m
  }, [rows])
  const root = (kids.get('root') ?? []).find((r) => r.domain === domain)
  const ingName = (id) => { const i = ings.find((x) => x.id === id); return i ? (pick(i.name) || i.name_key) : '' }

  const act = async (fn, done) => {
    setBusy(true); setMsg('')
    try { await fn(); await load(); if (done) setMsg(done) } catch (e) { setMsg(t('common.error') + e.message) } finally { setBusy(false) }
  }
  const must = (r) => { if (r.error) throw r.error; return r }

  const move = (node, d) => {
    const sib = kids.get(node.parent_id ?? 'root') ?? []
    const j = sib.findIndex((x) => x.id === node.id) + d
    if (j < 0 || j >= sib.length) return
    const a = [...sib]; [a[j - d], a[j]] = [a[j], a[j - d]]
    act(() => Promise.all(a.map((x, k) => supabase.from('ranking_nodes').update({ position: k }).eq('id', x.id).then(must))))
  }
  const add = (parent) => act(async () => {
    const sib = kids.get(parent.id) ?? []
    const slug = `${parent.slug}-${Math.random().toString(36).slice(2, 7)}`
    const { data } = must(await supabase.from('ranking_nodes').insert({ parent_id: parent.id, domain: parent.domain, slug, name: { zh: t('cat.new') }, position: sib.length }).select().single())
    setOpen((s) => new Set(s).add(parent.id))
    setEditing({ id: data.id, name: data.name, icon: '', is_hidden: false, ingredient_id: null })
  })
  const remove = (node) => {
    const count = (id) => (kids.get(id) ?? []).reduce((n, c) => n + 1 + count(c.id), 0)
    const n = count(node.id)
    if (!window.confirm(n ? t('cat.confirmDeleteTree').replace('{n}', n) : t('cat.confirmDelete'))) return
    act(() => supabase.from('ranking_nodes').delete().eq('id', node.id).then(must))
  }
  const save = () => act(async () => {
    const e = editing
    must(await supabase.from('ranking_nodes').update({ name: e.name, icon: e.icon || null, is_hidden: e.is_hidden, ingredient_id: e.ingredient_id || null }).eq('id', e.id))
    setEditing(null)
  }, t('cat.saved'))

  // 普通函数（不是组件），这样输入框打字时不会被重新挂载而失去焦点
  const row = (node, depth) => {
    const ch = kids.get(node.id) ?? []
    const isOpen = open.has(node.id)
    const ed = editing?.id === node.id
    return (
      <li key={node.id}>
        <div className={`flex items-center gap-2 py-2 pr-2 ${node.is_hidden ? 'opacity-50' : ''}`} style={{ paddingLeft: 8 + depth * 22 }}>
          <button className="w-7 h-7 grid place-items-center text-muted" aria-label={isOpen ? 'collapse' : 'expand'} disabled={!ch.length}
            onClick={() => setOpen((s) => { const n = new Set(s); n.has(node.id) ? n.delete(node.id) : n.add(node.id); return n })}>
            {ch.length ? (isOpen ? '▾' : '▸') : '·'}
          </button>
          <Pixel icon={node.icon} />
          <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(ed ? null : { id: node.id, name: { ...node.name }, icon: node.icon ?? '', is_hidden: node.is_hidden, ingredient_id: node.ingredient_id })}>
            <span className="font-medium">{pick(node.name) || '—'}</span>
            <span className="text-sm text-muted ml-2">{node.name?.en}</span>
            {ch.length > 0 && <span className="text-xs text-muted ml-2">({ch.length})</span>}
            {node.ingredient_id && <span className="text-xs text-primary ml-2">✓ {ingName(node.ingredient_id)}</span>}
            {node.is_hidden && <span className="text-xs text-muted ml-2">{t('cat.hidden')}</span>}
          </button>
          <button className="w-9 h-9 shrink-0 grid place-items-center rounded-full text-muted hover:bg-bg hover:text-ink disabled:opacity-40" title={t('cat.up')} disabled={busy} onClick={() => move(node, -1)}><ArrowUpIcon /></button>
          <button className="w-9 h-9 shrink-0 grid place-items-center rounded-full text-muted hover:bg-bg hover:text-ink disabled:opacity-40" title={t('cat.down')} disabled={busy} onClick={() => move(node, 1)}><ArrowDownIcon /></button>
          <button className="w-9 h-9 shrink-0 grid place-items-center rounded-full text-muted hover:bg-bg hover:text-ink disabled:opacity-40" title={t('cat.addChild')} disabled={busy} onClick={() => add(node)}><PlusIcon /></button>
          <button className="w-9 h-9 shrink-0 grid place-items-center rounded-full text-muted hover:bg-bg hover:text-ink disabled:opacity-40" title={t('cat.delete')} disabled={busy} onClick={() => remove(node)}><TrashIcon /></button>
        </div>
        {ed && (
          <div className="mx-2 mb-3 card p-4 grid gap-3 bg-bg" style={{ marginLeft: 8 + depth * 22 + 36 }}>
            <div className="grid sm:grid-cols-3 gap-3">
              {['zh', 'en', 'ko'].map((l) => (
                <label key={l} className="text-sm">{l.toUpperCase()}
                  <input className="input mt-1" value={editing.name?.[l] ?? ''} onChange={(e) => setEditing({ ...editing, name: { ...editing.name, [l]: e.target.value } })} />
                </label>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-sm">{t('cat.icon')}
                <span className="flex items-center gap-2 mt-1">
                  <input className="input" value={editing.icon} placeholder="broccoli" onChange={(e) => setEditing({ ...editing, icon: e.target.value })} />
                  {editing.icon.split(',').filter(Boolean).slice(0, 4).map((k) => <Pixel key={k} icon={k} size={28} />)}
                </span>
              </label>
              <label className="text-sm">{t('cat.ingredient')}
                <select className="input mt-1" value={editing.ingredient_id ?? ''} onChange={(e) => setEditing({ ...editing, ingredient_id: e.target.value || null })}>
                  <option value="">—</option>
                  {ings.map((i) => <option key={i.id} value={i.id}>{pick(i.name) || i.name_key} · {i.name_key}</option>)}
                </select>
              </label>
            </div>
            <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={editing.is_hidden} onChange={(e) => setEditing({ ...editing, is_hidden: e.target.checked })} /> {t('cat.hide')}</label>
            <div className="flex gap-2">
              <button className="btn-primary" disabled={busy} onClick={save}>{t('cat.save')}</button>
              <button className="btn-outline" onClick={() => setEditing(null)}>{t('cat.cancel')}</button>
            </div>
          </div>
        )}
        {isOpen && ch.length > 0 && <ul>{ch.map((c) => row(c, depth + 1))}</ul>}
      </li>
    )
  }

  if (!rows) return <p className="mt-4 text-muted">{msg || t('common.loading')}</p>
  return (
    <div className="mt-4">
      <p className="text-sm text-muted">{t('cat.hint')}</p>
      <div className="mt-3 flex gap-2">
        {DOMAINS.map((d) => {
          const r = (kids.get('root') ?? []).find((x) => x.domain === d)
          return r && <button key={d} aria-pressed={domain === d} onClick={() => setDomain(d)}
            className={`min-h-11 px-4 rounded-full border ${domain === d ? 'bg-ink text-white border-ink' : 'border-line bg-card'}`}>{pick(r.name)}</button>
        })}
      </div>
      {root && (
        <div className="mt-4 card">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line">
            <span className="font-medium">{pick(root.name)}</span>
            <button className="btn-outline min-h-10 px-4 text-sm" disabled={busy} onClick={() => add(root)}><PlusIcon /> {t('cat.addTop')}</button>
          </div>
          <ul className="divide-y divide-line">{(kids.get(root.id) ?? []).map((c) => row(c, 0))}</ul>
        </div>
      )}
      {msg && <p role="status" className="mt-3 text-sm text-primary">{msg}</p>}
    </div>
  )
}
