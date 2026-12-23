import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { shrinkImage } from '../lib/api.js'

// 后台「一键压缩旧图」：扫描 media 桶里的全部图片，超过阈值的在浏览器里压到最长边 1200px，
// 原路径覆盖上传（网址不变，页面不用改）。只有管理员能覆盖别人文件夹里的图（Storage 规则已允许）。
const LIMIT = 300 * 1024 // 超过 300KB 才压
const IMG = /\.(jpe?g|png|webp|bmp)$/i
const kb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)

async function listAll(prefix = '', out = []) {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from('media').list(prefix, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } })
    if (error) throw error
    for (const f of data ?? []) {
      const path = prefix ? `${prefix}/${f.name}` : f.name
      if (f.id == null) await listAll(path, out) // 文件夹
      else if (IMG.test(f.name)) out.push({ path, size: f.metadata?.size ?? 0, type: f.metadata?.mimetype ?? '' })
    }
    if (!data || data.length < 1000) break
  }
  return out
}

export default function ImageCompressor() {
  const [scan, setScan] = useState(null) // { all, big }
  const [busy, setBusy] = useState('')
  const [prog, setProg] = useState(null) // { done, total, before, after, fail }
  const [err, setErr] = useState('')
  const stop = useRef(false)

  async function doScan() {
    setBusy('scan'); setErr(''); setProg(null)
    try {
      const all = await listAll()
      setScan({ all, big: all.filter((f) => f.size > LIMIT) })
    } catch (e) { setErr(e.message || String(e)) }
    setBusy('')
  }

  async function run() {
    const list = scan.big
    stop.current = false; setBusy('run'); setErr('')
    const p = { done: 0, total: list.length, before: 0, after: 0, fail: 0, skip: 0 }
    setProg({ ...p })
    const doneSet = new Set()
    for (const f of list) {
      if (stop.current) break
      try {
        const url = supabase.storage.from('media').getPublicUrl(f.path).data.publicUrl
        const blob = await (await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' })).blob()
        const file = new File([blob], f.path.split('/').pop(), { type: blob.type || f.type || 'image/jpeg' })
        const small = await shrinkImage(file)
        if (small === file || small.size >= file.size * 0.9) { p.skip++ } else {
          const { error } = await supabase.storage.from('media').upload(f.path, small, { contentType: small.type, upsert: true, cacheControl: '3600' })
          if (error) throw error
          p.before += file.size; p.after += small.size
        }
      } catch { p.fail++ }
      p.done++; doneSet.add(f.path); setProg({ ...p })
    }
    setScan((s) => ({ ...s, big: s.big.filter((f) => !doneSet.has(f.path)) }))
    setBusy('')
  }

  const total = scan?.all.reduce((s, f) => s + f.size, 0) ?? 0
  const bigTotal = scan?.big.reduce((s, f) => s + f.size, 0) ?? 0
  return (
    <div className="mt-6 max-w-2xl">
      <p className="text-muted text-[15px] leading-relaxed">
        新上传的图片已经会自动压缩。这里处理以前传上来的大图：超过 300KB 的图片压到最长边 1200 像素（约 150KB），
        <b className="text-ink font-medium">原地址覆盖</b>，菜谱和产品页里的图片网址都不用改。压缩在你的浏览器里进行，请保持页面打开直到完成。
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn-outline min-h-11" disabled={!!busy} onClick={doScan}>{busy === 'scan' ? '扫描中…' : scan ? '重新扫描' : '① 扫描图片'}</button>
        {scan && scan.big.length > 0 && (busy === 'run'
          ? <button type="button" className="btn-outline min-h-11" onClick={() => { stop.current = true }}>暂停</button>
          : <button type="button" className="btn-primary min-h-11" onClick={run}>② 一键压缩 {scan.big.length} 张</button>)}
      </div>
      {err && <p role="alert" className="mt-4 text-red-700 text-sm">{err}</p>}
      {scan && (
        <div className="mt-6 rounded-2xl border border-line bg-card p-5 text-[15px]">
          <p>共 <b>{scan.all.length}</b> 张图片，合计 <b>{kb(total)}</b></p>
          <p className="mt-1">需要压缩：<b className="text-primary">{scan.big.length}</b> 张，合计 {kb(bigTotal)}</p>
          {scan.big.length === 0 && <p className="mt-2 text-muted">没有需要压缩的大图 ✓</p>}
        </div>
      )}
      {prog && (
        <div className="mt-4 rounded-2xl border border-line bg-card p-5 text-[15px]" aria-live="polite">
          <div className="h-2 rounded-full bg-line overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} /></div>
          <p className="mt-3">{prog.done} / {prog.total}{busy !== 'run' && prog.done === prog.total ? ' · 完成 ✓' : busy !== 'run' ? ' · 已暂停' : ''}</p>
          {prog.before > 0 && <p className="mt-1 text-muted">{kb(prog.before)} → {kb(prog.after)}，省下 <b className="text-ink">{kb(prog.before - prog.after)}</b></p>}
          {(prog.skip > 0 || prog.fail > 0) && <p className="mt-1 text-muted text-sm">{prog.skip > 0 && `${prog.skip} 张已经够小，跳过`}{prog.skip > 0 && prog.fail > 0 && ' · '}{prog.fail > 0 && `${prog.fail} 张失败（可以重新扫描后再试）`}</p>}
        </div>
      )}
    </div>
  )
}
