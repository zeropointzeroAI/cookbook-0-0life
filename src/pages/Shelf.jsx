import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { supabase } from '../lib/supabase.js'
import { listItems, imgUrl } from '../lib/api.js'

// 我的菜谱夹：卡片散落 / 整齐摆放，拖进分类盒归类。
// 拖拽手感：按速度做 3D 倾斜 + 松手惯性 + 弹簧回弹（CSS 3D，不用 WebGL）。
// 存储：未登录存在本机浏览器；登录后存到 shelf_state，换设备也在。
const KEY = 'cookbook.shelf.v1'
const EXTRA = ['#B7D98B', '#C8B5E6', '#7FC9B5', '#F2A7B8', '#D7C4A0']
const CAT_COLORS = { chinese: '#D9543F', korean: '#F3F1EB', mexican: '#F6874B', italian: '#9CC5E8', western: '#9CC5E8', snack: '#F2D25A', 'kid-diy': '#B7D98B' }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function freshState(recipes, cats) {
  const cards = {}
  recipes.forEach((r, i) => {
    cards[r.id] = { loc: 'table', fx: clamp((i % 5) / 4 + (Math.random() - 0.5) * 0.12, 0, 1), fy: clamp(Math.floor(i / 5) * 0.8 + 0.06 + (Math.random() - 0.5) * 0.14, 0, 1), rot: Math.random() * 22 - 11, ord: i }
  })
  return { mode: 'scatter', seq: recipes.length, cats, cards }
}

export default function Shelf() {
  const { t, pick, lang } = useI18n()
  const { user, ready } = useAuth()
  const nav = useNavigate()
  const appRef = useRef(null)
  const api = useRef({})
  const [ui, setUi] = useState({ mode: 'scatter', canUndo: false, loading: true, adding: false, empty: false })
  const [newName, setNewName] = useState('')

  useEffect(() => {
    if (!ready) return
    let alive = true, raf = 0
    const app = appRef.current
    const cleanup = []

    ;(async () => {
      const recipes = supabase ? await listItems({ type: 'recipe', limit: 200 }) : []
      if (!alive) return
      // 默认分类盒：用菜谱已有的分类
      const seen = new Map()
      recipes.forEach((r) => r.categories.filter((c) => c.type === 'recipe').forEach((c) => seen.set(c.slug, c)))
      const defaultCats = [...seen.values()].map((c) => ({ id: c.slug, name: pick(c.name), c: CAT_COLORS[c.slug] || EXTRA[0], builtin: true }))

      let S = null
      try { S = JSON.parse(localStorage.getItem(KEY)) } catch { S = null }
      if (user && supabase) {
        const { data } = await supabase.from('shelf_state').select('positions').eq('user_id', user.id).maybeSingle()
        if (data?.positions?.cards) S = data.positions
      }
      if (!alive) return
      if (!S?.cards || !Array.isArray(S.cats)) S = freshState(recipes, defaultCats)
      const f = freshState(recipes, defaultCats)
      recipes.forEach((r) => { if (!S.cards[r.id]) S.cards[r.id] = { ...f.cards[r.id], ord: ++S.seq } })
      Object.keys(S.cards).forEach((id) => { if (!recipes.some((r) => r.id === id)) delete S.cards[id] })
      recipes.forEach((r) => { const c = S.cards[r.id]; if (c.loc !== 'table' && !S.cats.some((k) => k.id === c.loc)) c.loc = 'table' })

      const hist = []
      let saveTimer = 0
      const save = () => {
        try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* ignore */ }
        if (user && supabase) {
          clearTimeout(saveTimer)
          saveTimer = setTimeout(() => supabase.from('shelf_state').upsert({ user_id: user.id, mode: S.mode, positions: S, updated_at: new Date().toISOString() }), 600)
        }
      }
      const snap = () => { hist.push(JSON.stringify(S)); if (hist.length > 60) hist.shift(); setUi((u) => ({ ...u, canUndo: true })) }

      // —— DOM：桌面 + 分类盒 + 卡片 ——
      app.innerHTML = '<section class="shelf-stage" aria-label="desk"><p class="shelf-empty" hidden></p></section><section class="shelf-boxes" aria-label="boxes"></section>'
      const stage = app.querySelector('.shelf-stage'), boxesEl = app.querySelector('.shelf-boxes'), emptyEl = app.querySelector('.shelf-empty')
      emptyEl.textContent = t('shelf.deskEmpty')
      const P = {}
      recipes.forEach((r, i) => {
        const el = document.createElement('article')
        el.className = 'shelf-card'; el.tabIndex = 0; el.dataset.id = r.id
        el.setAttribute('aria-label', pick(r.title))
        const cover = imgUrl(r.cover_url)
        el.innerHTML = `<div class="paper"><div class="frame"><span class="mark">0.0_Cook</span>${cover ? `<img src="${esc(cover)}" alt="" draggable="false">` : '<span class="noimg"></span>'}<h3 class="zh">${esc(pick(r.title))}</h3><p class="ft"><span>No. ${String(i + 1).padStart(2, '0')}</span>${r.recipe?.minutes ? `<span>${r.recipe.minutes} min</span>` : ''}</p></div><i class="sheen"></i></div>`
        app.appendChild(el)
        P[r.id] = { el, paper: el.firstChild, x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, tx: 0, ty: 0, tr: 0, ts: 1, ax: 0, ay: 0, hx: 0, hy: 0, drag: false, init: false }
      })
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      const isNew = !localStorage.getItem(KEY)

      const renderBoxes = () => {
        boxesEl.innerHTML = S.cats.map((c) => `<div class="shelf-box" data-cat="${esc(c.id)}" style="--c:${esc(c.c)}"><div class="well"><div class="lip"><span class="hint">${esc(t('shelf.dropHere'))}</span></div></div><div class="lab"><b>${esc(c.name)}</b><span></span>${c.builtin ? '' : `<button class="del" data-del="${esc(c.id)}" aria-label="${esc(t('shelf.delete'))} ${esc(c.name)}">×</button>`}</div></div>`).join('')
      }
      let CW = 160, CH = 226
      const rel = (el) => { const a = app.getBoundingClientRect(), b = el.getBoundingClientRect(); return { l: b.left - a.left, t: b.top - a.top, w: b.width, h: b.height } }
      const tableIds = () => recipes.map((r) => r.id).filter((id) => S.cards[id].loc === 'table').sort((a, b) => S.cards[a].ord - S.cards[b].ord)
      const layout = () => {
        const W = stage.clientWidth
        CW = Math.round(clamp(W / 5.6, 112, 176)); CH = Math.round(CW * 297 / 210)
        app.style.setProperty('--cw', CW + 'px')
        const ids = tableIds(), pad = 20, gap = 18
        let H
        if (S.mode === 'grid') {
          const cols = Math.max(1, Math.floor((W - 2 * pad + gap) / (CW + gap))), rows = Math.max(1, Math.ceil(ids.length / cols))
          H = rows * (CH + gap) - gap + 2 * pad
          const used = Math.min(cols, Math.max(ids.length, 1)) * (CW + gap) - gap, x0 = (W - used) / 2
          ids.forEach((id, i) => { const p = P[id]; p.tx = x0 + (i % cols) * (CW + gap) + CW / 2; p.ty = pad + Math.floor(i / cols) * (CH + gap) + CH / 2; p.tr = 0; p.ts = 1 })
        } else {
          H = Math.max(CH * 2.15 + 40, Math.min(innerHeight * 0.66, 700))
          ids.forEach((id) => { const c = S.cards[id], p = P[id]; p.tx = pad + CW / 2 + c.fx * (W - 2 * pad - CW); p.ty = pad + CH / 2 + c.fy * (H - 2 * pad - CH); p.tr = c.rot; p.ts = 1 })
        }
        if (!ids.length) H = 180
        stage.style.height = H + 'px'
        emptyEl.hidden = ids.length > 0
        const so = rel(stage)
        ids.forEach((id, i) => { const p = P[id]; p.tx += so.l; p.ty += so.t; if (!p.drag) p.el.style.zIndex = 10 + i })
        S.cats.forEach((cat) => {
          const b = boxesEl.querySelector(`[data-cat="${CSS.escape(cat.id)}"]`); if (!b) return
          const w = rel(b.querySelector('.well')), lip = rel(b.querySelector('.lip'))
          const items = recipes.map((r) => r.id).filter((id) => S.cards[id].loc === cat.id).sort((a, b2) => S.cards[a].ord - S.cards[b2].ord), n = items.length
          const s = Math.min(0.5, (w.w * 0.48) / CW), cw = CW * s
          const step = n > 1 ? Math.max(6, Math.min(cw * 0.5, (w.w - cw - 24) / (n - 1))) : 0
          items.forEach((id, i) => { const p = P[id], k = i - (n - 1) / 2; p.tx = w.l + w.w / 2 + k * step; p.ty = lip.t - CH * s * 0.18 + Math.abs(k) * 3; p.tr = k * 6; p.ts = s; if (!p.drag) p.el.style.zIndex = 40 + i })
          b.querySelector('.lab span').textContent = n ? `${n}` : t('shelf.empty')
          b.querySelector('.hint').hidden = n > 0
        })
        recipes.forEach((r, i) => {
          const p = P[r.id]
          if (!p.init) { p.init = true; p.x = p.tx; p.r = p.tr; p.s = p.ts; p.y = isNew && !reduce ? p.ty - innerHeight * 0.7 - i * 70 : p.ty; if (isNew) p.r = p.tr + (Math.random() - 0.5) * 60 }
        })
        setUi((u) => ({ ...u, mode: S.mode, canUndo: hist.length > 0, loading: false, empty: recipes.length === 0 }))
      }

      // —— 动画：弹簧 + 速度倾斜 ——
      let last = performance.now()
      const tick = (now) => {
        const dt = Math.min(0.033, (now - last) / 1000); last = now
        for (const r of recipes) {
          const p = P[r.id]
          if (p.drag) {
            const a = 1 - Math.exp(-32 * dt); p.x += (p.tx - p.x) * a; p.y += (p.ty - p.y) * a
            p.vx *= Math.exp(-6 * dt); p.vy *= Math.exp(-6 * dt)
            p.r += (p.tr - p.r) * (1 - Math.exp(-10 * dt)); p.s += (p.ts - p.s) * (1 - Math.exp(-14 * dt)); p.vr = p.vs = 0
          } else if (reduce) { p.x = p.tx; p.y = p.ty; p.r = p.tr; p.s = p.ts; p.vx = p.vy = 0 }
          else {
            const k = 150, c = 2 * Math.sqrt(k) * 0.7
            p.vx += (k * (p.tx - p.x) - c * p.vx) * dt; p.vy += (k * (p.ty - p.y) - c * p.vy) * dt; p.x += p.vx * dt; p.y += p.vy * dt
            const kr = 110, cr = 2 * Math.sqrt(kr) * 0.6; p.vr += (kr * (p.tr - p.r) - cr * p.vr) * dt; p.r += p.vr * dt
            const ks = 200, cs = 2 * Math.sqrt(ks) * 0.65; p.vs += (ks * (p.ts - p.s) - cs * p.vs) * dt; p.s += p.vs * dt
          }
          const tY = reduce ? 0 : clamp(p.vx * 0.03, -30, 30) + p.hx * 12, tX = reduce ? 0 : clamp(-p.vy * 0.03, -30, 30) - p.hy * 12
          const a = 1 - Math.exp(-14 * dt); p.ax += (tX - p.ax) * a; p.ay += (tY - p.ay) * a
          p.el.style.transform = `translate3d(${(p.x - CW / 2).toFixed(2)}px,${(p.y - CH / 2).toFixed(2)}px,0) rotate(${p.r.toFixed(2)}deg) scale(${p.s.toFixed(4)})`
          p.paper.style.transform = `rotateX(${p.ax.toFixed(2)}deg) rotateY(${p.ay.toFixed(2)}deg)`
          p.paper.style.setProperty('--sx', (50 + p.ay * 2.2).toFixed(1) + '%')
          p.paper.style.setProperty('--so', Math.min(1, (Math.abs(p.ax) + Math.abs(p.ay)) / 18).toFixed(2))
        }
        raf = requestAnimationFrame(tick)
      }

      // —— 拖拽 ——
      let D = null, hov = null
      const pt = (e) => { const a = app.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top } }
      const boxAt = (x, y) => { for (const b of boxesEl.querySelectorAll('.shelf-box')) { const r = b.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return b } return null }
      const setOver = (b) => { boxesEl.querySelectorAll('.shelf-box.over').forEach((x) => { if (x !== b) x.classList.remove('over') }); if (b) b.classList.add('over') }
      // 手机上长按 0.3 秒才开始拖，避免和页面滚动抢手势
      let pressTimer = 0, pending = null
      const startDrag = (e, el) => {
        const id = el.dataset.id, p = P[id], q = pt(e), inBox = S.cards[id].loc !== 'table'
        D = { id, p, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0, lx: q.x, ly: q.y, lt: performance.now(), ox: inBox ? 0 : q.x - p.x, oy: inBox ? CH * 0.2 : q.y - p.y }
        try { el.setPointerCapture(e.pointerId) } catch { /* ignore */ }
        p.drag = true; p.tx = p.x; p.ty = p.y; p.ts = 1.06; p.tr = p.r * 0.4; p.hx = p.hy = 0
        el.classList.add('lift'); el.style.zIndex = 500
      }
      const onDown = (e) => {
        const el = e.target.closest('.shelf-card'); if (!el || e.button !== 0 || D) return
        if (e.pointerType === 'touch') {
          pending = { e, el, x: e.clientX, y: e.clientY, t: performance.now() }
          pressTimer = setTimeout(() => { if (pending) { startDrag(pending.e, el); pending = null; navigator.vibrate?.(10) } }, 300)
          return
        }
        e.preventDefault(); startDrag(e, el)
      }
      const onMove = (e) => {
        if (pending && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 8) { clearTimeout(pressTimer); pending = null }
        if (D) {
          e.preventDefault()
          const q = pt(e), now = performance.now(), dt = Math.max(8, now - D.lt), p = D.p
          p.vx = p.vx * 0.7 + ((q.x - D.lx) / dt) * 1000 * 0.3; p.vy = p.vy * 0.7 + ((q.y - D.ly) / dt) * 1000 * 0.3
          D.lx = q.x; D.ly = q.y; D.lt = now
          D.moved = Math.max(D.moved, Math.hypot(e.clientX - D.sx, e.clientY - D.sy))
          p.tx = q.x - D.ox; p.ty = q.y - D.oy; p.tr = clamp(p.vx * 0.012, -14, 14)
          setOver(boxAt(e.clientX, e.clientY)); return
        }
        if (e.pointerType !== 'mouse') return
        const el = e.target.closest('.shelf-card')
        if (hov && (!el || el.dataset.id !== hov)) { P[hov].hx = P[hov].hy = 0; hov = null }
        if (el) { const r = el.getBoundingClientRect(), p = P[el.dataset.id]; hov = el.dataset.id; p.hx = ((e.clientX - r.left) / r.width - 0.5) * 2; p.hy = ((e.clientY - r.top) / r.height - 0.5) * 2 }
      }
      const onUp = (e, cancel) => {
        if (pending) {
          clearTimeout(pressTimer)
          const tap = performance.now() - pending.t < 300 && !cancel
          const id = pending.el.dataset.id; pending = null
          if (tap) nav(`/recipes/${id}`)
          return
        }
        if (!D) return
        const { id, p } = D, c = S.cards[id]
        p.drag = false; p.el.classList.remove('lift'); setOver(null)
        if (!cancel && D.moved < 6 && performance.now() - D.t < 450) { D = null; p.vx = p.vy = 0; layout(); nav(`/recipes/${id}`); return }
        const b = cancel ? null : boxAt(e.clientX, e.clientY)
        snap()
        if (b) { c.loc = b.dataset.cat; c.ord = ++S.seq }
        else if (S.mode === 'grid') {
          const others = tableIds().filter((x) => x !== id)
          let at = others.length
          if (others.length) { let best = 0, bd = Infinity; others.forEach((o, i) => { const d = Math.hypot(P[o].tx - p.x, P[o].ty - p.y); if (d < bd) { bd = d; best = i } }); at = p.x > P[others[best]].tx ? best + 1 : best }
          others.splice(at, 0, id); c.loc = 'table'; others.forEach((o, i) => { S.cards[o].ord = i })
        } else {
          c.loc = 'table'; c.ord = ++S.seq
          const so = rel(stage), pad = 20, W = stage.clientWidth, H = stage.clientHeight
          const x = p.x + p.vx * 0.14 - so.l, y = p.y + p.vy * 0.14 - so.t
          c.fx = clamp((x - pad - CW / 2) / Math.max(1, W - 2 * pad - CW), 0, 1)
          c.fy = clamp((y - pad - CH / 2) / Math.max(1, H - 2 * pad - CH), 0, 1)
          c.rot = clamp(p.r + p.vx * 0.004 + (Math.random() - 0.5) * 6, -16, 16)
        }
        D = null; save(); layout()
      }
      const onKey = (e) => { const el = e.target.closest?.('.shelf-card'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); nav(`/recipes/${el.dataset.id}`) } }
      const onBoxClick = (e) => {
        const d = e.target.closest('[data-del]'); if (!d) return
        snap(); const id = d.dataset.del
        S.cats = S.cats.filter((c) => c.id !== id)
        recipes.forEach((r) => { if (S.cards[r.id].loc === id) S.cards[r.id].loc = 'table' })
        save(); renderBoxes(); layout()
      }
      app.addEventListener('pointerdown', onDown)
      app.addEventListener('pointermove', onMove)
      app.addEventListener('pointerup', (e) => onUp(e, false))
      app.addEventListener('pointercancel', (e) => onUp(e, true))
      app.addEventListener('keydown', onKey)
      // 长按开始拖拽后，阻止页面跟着滚动
      const onTouchMove = (e) => { if (D) e.preventDefault() }
      app.addEventListener('touchmove', onTouchMove, { passive: false })
      app.addEventListener('contextmenu', (e) => { if (e.target.closest('.shelf-card')) e.preventDefault() })
      boxesEl.addEventListener('click', onBoxClick)
      const ro = new ResizeObserver(() => layout()); ro.observe(app)
      cleanup.push(() => ro.disconnect())

      // 给工具栏用的操作
      api.current = {
        setMode: (m) => { if (S.mode === m) return; snap(); S.mode = m; if (m === 'grid') tableIds().forEach((id, i) => { S.cards[id].ord = i }); save(); layout() },
        auto: () => {
          snap()
          const todo = recipes.filter((r) => S.cards[r.id].loc === 'table').map((r) => [r, r.categories.find((c) => S.cats.some((k) => k.id === c.slug))]).filter(([, c]) => c)
          todo.forEach(([r, c], i) => setTimeout(() => { S.cards[r.id].loc = c.slug; S.cards[r.id].ord = ++S.seq; save(); layout() }, reduce ? 0 : i * 110))
        },
        dump: () => { snap(); recipes.forEach((r) => { const c = S.cards[r.id]; if (c.loc !== 'table') { c.loc = 'table'; c.ord = ++S.seq } }); save(); layout() },
        undo: () => { if (!hist.length) return; S = JSON.parse(hist.pop()); save(); renderBoxes(); layout() },
        addCat: (name) => { snap(); const n = S.cats.filter((c) => !c.builtin).length; S.cats.push({ id: 'c' + Date.now().toString(36), name, c: EXTRA[n % EXTRA.length] }); save(); renderBoxes(); layout() },
      }
      renderBoxes(); layout()
      raf = requestAnimationFrame(tick)
    })()

    return () => { alive = false; cancelAnimationFrame(raf); cleanup.forEach((f) => f()); if (app) app.innerHTML = '' }
  }, [ready, user?.id, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.target.closest?.('input')) { e.preventDefault(); api.current.undo?.() } }
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey)
  }, [])

  const btn = 'min-h-11 px-4 rounded-md border border-ink/80 bg-card text-ink text-[15px] disabled:opacity-40'
  return (
    <main className="max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-24 py-8 sm:py-14">
      <div className="flex flex-wrap items-end gap-4 justify-between">
        <div>
          <h1 className="font-serif text-[40px] sm:text-[56px] leading-none">{t('nav.shelf')}</h1>
          <p className="mt-3 text-muted text-lg">{t('shelf.hint')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex rounded-md border border-ink/80 overflow-hidden" role="group">
            <button className={`min-h-11 px-4 text-[15px] ${ui.mode === 'scatter' ? 'bg-ink text-white' : 'bg-card'}`} aria-pressed={ui.mode === 'scatter'} onClick={() => api.current.setMode?.('scatter')}>{t('shelf.scatter')}</button>
            <button className={`min-h-11 px-4 text-[15px] ${ui.mode === 'grid' ? 'bg-ink text-white' : 'bg-card'}`} aria-pressed={ui.mode === 'grid'} onClick={() => api.current.setMode?.('grid')}>{t('shelf.grid')}</button>
          </span>
          <button className={btn} onClick={() => api.current.auto?.()}>{t('shelf.auto')}</button>
          <button className={btn} onClick={() => api.current.dump?.()}>{t('shelf.dump')}</button>
          <button className={btn} disabled={!ui.canUndo} onClick={() => api.current.undo?.()}>{t('shelf.undo')}</button>
          {ui.adding ? (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newName.trim()) { api.current.addCat?.(newName.trim()); setNewName(''); setUi((u) => ({ ...u, adding: false })) } }}>
              <label htmlFor="shelf-cat" className="sr-only">{t('shelf.newCat')}</label>
              <input id="shelf-cat" autoFocus maxLength={12} className="input w-40" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('shelf.newCatPh')} />
              <button className="btn-primary">{t('shelf.add')}</button>
            </form>
          ) : <button className={btn} onClick={() => setUi((u) => ({ ...u, adding: true }))}><span className="text-primary">+</span> {t('shelf.newCat')}</button>}
        </div>
      </div>
      {ui.loading && <p className="mt-8 text-muted">{t('common.loading')}</p>}
      {ui.empty && !ui.loading && <p className="mt-8 text-muted">{t('list.empty')}</p>}
      <div ref={appRef} className="shelf-app mt-8" />
      <p className="mt-4 text-sm text-muted">{user ? t('shelf.savedAccount') : t('shelf.savedLocal')}</p>
    </main>
  )
}
