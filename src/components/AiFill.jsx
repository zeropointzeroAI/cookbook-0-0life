import { useState } from 'react'
import { AI_SITES, extractJson } from '../lib/prompts.js'

// ✨ AI 填写：复制提示词 → 打开任一 AI → 把回复整段粘贴回来 → 一键填入
export default function AiFill({ prompt, onFill, hint, done = '已填入 ✓ 可在「详细编辑」里检查' }) {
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
        <button type="button" disabled={!paste.trim()} onClick={() => { try { onFill(extractJson(paste)); setPaste(''); setMsg(done) } catch { setMsg('没读到 JSON，请把 AI 回复的整段粘贴进来') } }}
          className="h-10 px-4 rounded-lg border border-primary/60 bg-white text-[14px] disabled:opacity-50">一键填入</button>
        {msg && <span className="text-[14px] text-muted">{msg}</span>}
      </div>
    </div>
  )
}

