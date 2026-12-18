import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useAsync } from '../lib/useAsync.js'
import { listComments, addComment, deleteComment, setLike, uploadImage, listItems, imgUrl } from '../lib/api.js'
import { ItemCard, ProductCard } from './Cards.jsx'
import { TrashIcon } from './Icons.jsx'
import { platformOf, DISCLOSURE_KO } from '../lib/ingredients.js'

// 标签：显示成 #早餐 #素食，点了去全部菜谱按标签筛选
export function TagChips({ tags, className = '' }) {
  const { pick } = useI18n()
  if (!tags?.length) return null
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {tags.map((g) => (
        <Link key={g.id} to={`/recipes?tag=${g.slug}`} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-[14px] hover:bg-primary/20">
          #{pick(g.name)}
        </Link>
      ))}
    </div>
  )
}

const H2 = ({ children, extra }) => (
  <div className="flex items-end justify-between gap-4">
    <h2 className="font-serif text-[32px] sm:text-[40px] leading-tight">{children}</h2>
    {extra}
  </div>
)

// 相关产品：用料里绑定的第一名产品 + 手动关联的产品（厨具等），去重后横向滑动
export function RelatedProducts({ products }) {
  const { t } = useI18n()
  const list = useMemo(() => {
    const seen = new Set()
    return (products || []).filter((p) => p && !seen.has(p.id) && seen.add(p.id))
  }, [products])
  if (!list.length) return null
  return (
    <section className="mt-16 sm:mt-20">
      <H2>{t('rx.products')}</H2>
      <div className="mt-6 flex gap-4 overflow-x-auto pb-3 -mx-1 px-1 snap-x">
        {list.map((p) => <div key={p.id} className="shrink-0 w-[46%] sm:w-[260px] snap-start"><ProductCard item={p} /></div>)}
      </div>
      {/* 联盟链接说明（Coupang Partners 等要求放在链接附近） */}
      <div className="mt-2 text-[13px] text-muted grid gap-1">
        <p>{t('product.affiliate')}</p>
        {[...new Set(list.map((p) => platformOf(p.product?.affiliate_url || p.affiliate_url || '')).filter(Boolean))].map((pf) => <p key={pf} lang="ko">{DISCLOSURE_KO[pf] || DISCLOSURE_KO.other}</p>)}
      </div>
    </section>
  )
}

// 看大图：点背景或按 Esc 关闭，左右键切换
function Lightbox({ images, index, onClose, onGo }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') onGo(1); if (e.key === 'ArrowLeft') onGo(-1) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [onClose, onGo])
  return (
    <div className="fixed inset-0 z-[60] bg-black/85 grid place-items-center p-4" onClick={onClose} role="dialog" aria-modal="true">
      <img src={imgUrl(images[index].url)} alt="" className="max-w-full max-h-[85vh] rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
      <button type="button" className="absolute top-4 right-5 text-white text-3xl" aria-label="Close" onClick={onClose}>×</button>
    </div>
  )
}

const timeAgo = (iso, lang) => {
  try { return new Date(iso).toLocaleDateString(lang === 'zh' ? 'zh-CN' : lang === 'ko' ? 'ko-KR' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' }) } catch { return '' }
}

// 评论区：最上面一行是所有评论图片，下面是评论（点赞多的在前），登录后可发、可带 4 张图
export function Comments({ itemId }) {
  const { t, lang } = useI18n()
  const { session, isAdmin } = useAuth()
  const uid = session?.user?.id
  const list = useAsync(() => listComments(itemId), [itemId])
  const [body, setBody] = useState('')
  const [imgs, setImgs] = useState([]) // 已上传的图片网址
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [view, setView] = useState(null) // 大图序号
  const [flash, setFlash] = useState(null) // 高亮的评论
  const fileRef = useRef(null)

  const comments = list.data ?? []
  const allImgs = useMemo(() => comments.flatMap((c) => (c.images || []).map((url) => ({ url, cid: c.id }))), [comments])

  async function onFiles(files) {
    const room = 4 - imgs.length
    if (!files.length || room <= 0) return
    setBusy('img'); setErr('')
    try { for (const f of files.slice(0, room)) { const url = await uploadImage(f, uid, 'comments'); setImgs((x) => [...x, url]) } }
    catch (e) { setErr(e.message) }
    setBusy('')
  }
  async function submit(e) {
    e.preventDefault()
    if (!body.trim() && !imgs.length) return
    setBusy('send'); setErr('')
    try { await addComment(itemId, body.trim(), imgs); setBody(''); setImgs([]); list.reload() }
    catch (e2) { setErr(e2.message) }
    setBusy('')
  }
  async function like(c) {
    if (!uid) return
    try { await setLike(c.id, !c.likedBy.has(uid)); list.reload() } catch (e) { setErr(e.message) }
  }
  async function remove(c) {
    if (busy) return
    setBusy(`del-${c.id}`)
    try { await deleteComment(c.id); list.reload() } catch (e) { setErr(e.message) }
    setBusy('')
  }
  function openImg(k) {
    setView(k)
    const cid = allImgs[k]?.cid
    setFlash(cid)
    document.getElementById(`c-${cid}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => setFlash(null), 2000)
  }

  return (
    <section className="mt-16 sm:mt-20" id="comments">
      <H2 extra={<span className="text-muted">{comments.length > 0 && t('rx.count').replace('{n}', comments.length)}</span>}>{t('rx.comments')}</H2>

      {allImgs.length > 0 && (
        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {allImgs.map((m, k) => (
            <button key={`${m.url}-${k}`} type="button" onClick={() => openImg(k)} className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-line">
              <img src={imgUrl(m.url)} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {uid ? (
        <form onSubmit={submit} className="mt-6 card p-4 sm:p-5 grid gap-3">
          <textarea className="input min-h-24" maxLength={2000} value={body} placeholder={t('rx.placeholder')} onChange={(e) => setBody(e.target.value)} />
          {imgs.length > 0 && (
            <div className="flex gap-2">
              {imgs.map((u, k) => (
                <span key={u} className="relative w-16 h-16 rounded-md overflow-hidden">
                  <img src={imgUrl(u)} alt="" className="w-full h-full object-cover" />
                  <button type="button" aria-label="remove" className="absolute top-0 right-0 w-5 h-5 bg-black/60 text-white text-xs" onClick={() => setImgs((x) => x.filter((_, j) => j !== k))}>×</button>
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-outline min-h-11 text-sm" disabled={imgs.length >= 4 || !!busy} onClick={() => fileRef.current?.click()}>
              {busy === 'img' ? t('common.loading') : `${t('rx.addPhoto')} (${imgs.length}/4)`}
            </button>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles([...(e.target.files || [])]); e.target.value = '' }} />
            <button type="submit" className="btn-primary min-h-11 px-6 ml-auto" disabled={(!body.trim() && !imgs.length) || !!busy}>{busy === 'send' ? t('common.loading') : t('rx.send')}</button>
          </div>
        </form>
      ) : (
        <p className="mt-6 card p-5 text-muted"><Link to="/login" className="text-primary underline">{t('rx.login')}</Link></p>
      )}
      {err && <p className="mt-3 text-primary text-sm">{err}</p>}

      <ul className="mt-6 grid gap-4">
        {comments.map((c) => (
          <li key={c.id} id={`c-${c.id}`} className={`card p-4 sm:p-5 transition-shadow ${flash === c.id ? 'ring-2 ring-primary' : ''}`}>
            <div className="flex items-center gap-3">
              {c.user?.avatar_url
                ? <img src={imgUrl(c.user.avatar_url)} alt="" className="w-9 h-9 rounded-full object-cover" />
                : <span className="w-9 h-9 rounded-full bg-ink text-white grid place-items-center text-sm">{(c.user?.display_name || '?').slice(0, 1)}</span>}
              <span className="min-w-0">
                <span className="block font-medium">{c.user?.display_name || t('rx.anon')}</span>
                <span className="block text-[13px] text-muted">{timeAgo(c.created_at, lang)}</span>
              </span>
              {(isAdmin || c.user?.id === uid) && (
                <button type="button" className="ml-auto p-2 text-muted hover:text-primary" aria-label={t('rx.delete')} title={t('rx.delete')} disabled={!!busy} onClick={() => remove(c)}><TrashIcon /></button>
              )}
            </div>
            {c.body && <p className="mt-3 whitespace-pre-line leading-relaxed">{c.body}</p>}
            {c.images?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {c.images.map((u) => (
                  <button key={u} type="button" onClick={() => setView(allImgs.findIndex((m) => m.url === u && m.cid === c.id))} className="w-24 h-24 rounded-md overflow-hidden bg-line">
                    <img src={imgUrl(u)} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={() => like(c)} disabled={!uid} aria-pressed={!!uid && c.likedBy.has(uid)}
              className={`mt-3 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full border text-sm ${uid && c.likedBy.has(uid) ? 'bg-primary text-white border-primary' : 'border-line hover:bg-white'} disabled:opacity-70`}>
              <span aria-hidden>👍</span>{c.likes > 0 ? c.likes : t('rx.like')}
            </button>
          </li>
        ))}
      </ul>
      {!list.loading && !comments.length && <p className="mt-4 text-muted">{t('rx.empty')}</p>}

      {view != null && allImgs[view] && <Lightbox images={allImgs} index={view} onClose={() => setView(null)} onGo={(d) => setView((v) => (v + d + allImgs.length) % allImgs.length)} />}
    </section>
  )
}

// 相关菜谱：共同标签越多越靠前，同菜系再加分，取 6 道
export function RelatedRecipes({ item }) {
  const { t } = useI18n()
  const all = useAsync(() => listItems({ type: 'recipe', limit: 300 }), [])
  const picks = useMemo(() => {
    const tags = new Set((item.tags || []).map((g) => g.id))
    const cats = new Set((item.categories || []).map((c) => c.id))
    return (all.data || [])
      .filter((x) => x.id !== item.id)
      .map((x) => ({ x, s: (x.tags || []).filter((g) => tags.has(g.id)).length * 2 + (x.categories || []).filter((c) => cats.has(c.id)).length }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6).map((r) => r.x)
  }, [all.data, item])
  if (!picks.length) return null
  return (
    <section className="mt-16 sm:mt-20">
      <H2>{t('rx.related')}</H2>
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        {picks.map((x) => <ItemCard key={x.id} item={x} />)}
      </div>
    </section>
  )
}
