import { useRef, useState } from 'react'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { uploadImage, imgUrl } from '../lib/api.js'

// 商品图片：点一下选文件，或者点框后 Ctrl+V 粘贴截图；也可以直接粘贴图片网址
export default function ImagePicker({ value, onChange }) {
  const { session } = useAuth()
  const { t } = useI18n()
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function upload(file) {
    if (!file || !file.type.startsWith('image/')) return
    setBusy(true); setErr('')
    try { const u = await uploadImage(file, session.user.id, 'products', { crop: 1 }); if (u) onChange(u) }
    catch (e) { setErr(e.message) }
    setBusy(false)
  }

  function onPaste(e) {
    const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
    if (file) { e.preventDefault(); upload(file) }
  }

  return (
    <div className="flex items-center gap-2 min-w-0">
      <button type="button" onClick={() => fileRef.current?.click()} onPaste={onPaste}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files?.[0]) }}
        title={t('img.hint')} aria-label={t('img.upload')}
        className="shrink-0 w-10 h-10 rounded-md border border-dashed border-line bg-bg overflow-hidden grid place-items-center text-muted text-lg focus:outline-2 focus:outline-primary">
        {busy ? '…' : value ? <img src={imgUrl(value)} alt="" className="w-full h-full object-cover" /> : '+'}
      </button>
      <input className="input text-sm flex-1 min-w-0" value={value} onChange={(e) => onChange(e.target.value)} onPaste={onPaste}
        placeholder={t('img.placeholder')} aria-label={t('imp.image')} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = '' }} />
      {err && <span className="text-[12px] text-primary">{err}</span>}
    </div>
  )
}
