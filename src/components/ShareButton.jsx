import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { useI18n } from '../lib/i18n.jsx'
import { BrandIcon } from './BrandIcons.jsx'
const LinkIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
const MoreIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>


const ShareIcon = (p) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}><path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6" /></svg>
const touch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

// 分享：手机 → 系统分享面板；电脑 → 复制链接 / 微信二维码 / KakaoTalk / Facebook / X
export default function ShareButton({ url, title = '', text = '', round = false, icon = false, className = '' }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [qr, setQr] = useState(null)
  const [note, setNote] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!ref.current?.contains(e.target)) { setOpen(false); setQr(null) } }
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [open])

  const copy = async (msg) => { try { await navigator.clipboard.writeText(url) } catch { /* ignore */ } setNote(msg); setTimeout(() => setNote(''), 2200) }
  const click = async () => {
    if (touch() && navigator.share) { try { await navigator.share({ title, text, url }) } catch { /* 取消 */ } return }
    setOpen((x) => !x); setQr(null)
  }
  const wechat = async () => setQr(await QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: '#201914', light: '#FFFFFF' } }))
  const u = encodeURIComponent(url), tt = encodeURIComponent(title)
  const item = 'w-full text-left px-4 py-2.5 hover:bg-bg text-[15px] flex items-center gap-3'

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      {icon ? (
        <button type="button" onClick={click} aria-haspopup="menu" aria-expanded={open} aria-label={t('share.btn')} data-tip={open ? undefined : t('share.btn')} className={`icon-btn ${open ? 'is-on' : ''}`}>
          <ShareIcon />
        </button>
      ) : (
      <button type="button" onClick={click} aria-haspopup="menu" aria-expanded={open} aria-label={t('share.btn')} title={t('share.btn')}
        className={round
          ? 'w-[46px] h-[46px] rounded-full border border-line bg-card hover:bg-white grid place-items-center'
          : 'btn-outline'}>
        <ShareIcon />{!round && <span>{t('share.btn')}</span>}
      </button>
      )}
      {open && (
        <div role="menu" className="absolute z-50 mt-2 right-0 w-64 card shadow-lg py-1 text-left">
          {qr ? (
            <div className="p-4 grid justify-items-center gap-2">
              <img src={qr} alt="QR" className="w-44 h-44" />
              <p className="text-[13px] text-muted text-center">{t('share.wechatHint')}</p>
            </div>
          ) : (
            <>
              <button role="menuitem" type="button" className={item} onClick={() => copy(t('share.copied'))}><LinkIcon /> {t('share.copy')}</button>
              <button role="menuitem" type="button" className={item} onClick={wechat}><BrandIcon name="wechat" /> {t('share.wechat')}</button>
              <button role="menuitem" type="button" className={item} onClick={() => copy(t('share.kakaoHint'))}><BrandIcon name="kakao" /> {t('share.kakao')}</button>
              <a role="menuitem" className={item} target="_blank" rel="noopener" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}><BrandIcon name="facebook" /> Facebook</a>
              <a role="menuitem" className={item} target="_blank" rel="noopener" href={`https://twitter.com/intent/tweet?url=${u}&text=${tt}`}><BrandIcon name="x" /> X</a>
              {navigator.share && <button role="menuitem" type="button" className={item} onClick={() => navigator.share({ title, text, url }).catch(() => {})}><MoreIcon /> {t('share.more')}</button>}
            </>
          )}
          {note && <p className="px-4 py-2 text-[13px] text-[#3F5A2E] border-t border-line">{note}</p>}
        </div>
      )}
      {!open && note && <span className="absolute left-1/2 -translate-x-1/2 top-full mt-2 whitespace-nowrap text-[13px] bg-ink text-white px-3 py-1.5 rounded-lg z-50">{note}</span>}
    </div>
  )
}
