import { useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { FRUITS, SKIN, HAIRC, HATS, DEFAULT_ME, parseSpec, fruitSpec, meSpec, pixelSVG, defaultFruit } from '../lib/pixelAvatar.js'

// 像素头像编辑：「水果」10 个默认头像任选；「自己捏」选肤色、发型、发色、眼睛、嘴巴、帽子（5 色）、耳环
export default function AvatarEditor({ value, userId, onSave, onCancel, busy }) {
  const { t, lang } = useI18n()
  const p = parseSpec(value)
  const [tab, setTab] = useState(p?.kind === 'me' ? 'me' : 'fruit')
  const [fruit, setFruit] = useState(p?.fruit || defaultFruit(userId))
  const [me, setMe] = useState(p?.me || DEFAULT_ME)
  const spec = tab === 'me' ? meSpec(me) : fruitSpec(fruit)
  const set = (k, v) => setMe((x) => ({ ...x, [k]: v }))
  const shuffle = () => {
    const r = (n) => Math.floor(Math.random() * n)
    if (tab === 'fruit') setFruit(FRUITS[r(FRUITS.length)].k)
    else setMe({ skin: r(5), hair: r(4), hairColor: r(5), eyes: r(3), mouth: r(3), acc: r(2), hat: r(2), hatColor: r(5) })
  }
  const chip = (on) => `h-9 px-3.5 rounded-full border-2 text-[14px] ${on ? 'border-primary bg-[#F6E3D3]' : 'border-line bg-card'}`
  const sw = (on) => `w-9 h-9 rounded-full border-2 ${on ? 'border-primary' : 'border-line'}`
  const Row = ({ title, children }) => (
    <div className="flex items-center gap-3 flex-wrap"><span className="w-16 shrink-0 text-[14px] text-muted">{title}</span><div className="flex flex-wrap gap-2">{children}</div></div>
  )
  const opts = (key) => t(key).split('|')
  return (
    <div className="card p-5 sm:p-7 grid gap-6">
      <div className="flex flex-wrap items-center gap-6">
        <img src={pixelSVG(spec, userId)} alt="" className="w-36 h-36 rounded-full border border-line" style={{ imageRendering: 'pixelated' }} />
        <div className="grid gap-3">
          <div className="inline-flex p-1 rounded-full bg-line/60 w-max">
            {[['fruit', t('av.fruits')], ['me', t('av.custom')]].map(([k, label]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`h-9 px-4 rounded-full text-[14px] ${tab === k ? 'bg-card shadow-sm' : 'text-muted'}`}>{label}</button>
            ))}
          </div>
          <button type="button" onClick={shuffle} className="h-9 px-4 rounded-full border border-line bg-card text-[14px] w-max">🎲 {t('av.random')}</button>
        </div>
      </div>

      {tab === 'fruit' ? (
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-3">
          {FRUITS.map((f) => (
            <button key={f.k} type="button" onClick={() => setFruit(f.k)} title={f[lang] || f.zh}
              className={`rounded-full p-0.5 border-2 ${fruit === f.k ? 'border-primary' : 'border-transparent'}`}>
              <img src={pixelSVG(fruitSpec(f.k))} alt={f[lang] || f.zh} className="w-full aspect-square rounded-full" style={{ imageRendering: 'pixelated' }} />
            </button>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          <Row title={t('av.skin')}>{SKIN.map((c, i) => <button key={c} type="button" aria-label={`${t('av.skin')} ${i + 1}`} className={sw(me.skin === i)} style={{ background: c }} onClick={() => set('skin', i)} />)}</Row>
          <Row title={t('av.hair')}>{opts('av.hairs').map((x, i) => <button key={x} type="button" className={chip(me.hair === i)} onClick={() => set('hair', i)}>{x}</button>)}</Row>
          <Row title={t('av.hairColor')}>{HAIRC.map((c, i) => <button key={c} type="button" aria-label={`${t('av.hairColor')} ${i + 1}`} className={sw(me.hairColor === i)} style={{ background: c }} onClick={() => set('hairColor', i)} />)}</Row>
          <Row title={t('av.eyes')}>{opts('av.eyeOpts').map((x, i) => <button key={x} type="button" className={chip(me.eyes === i)} onClick={() => set('eyes', i)}>{x}</button>)}</Row>
          <Row title={t('av.mouth')}>{opts('av.mouthOpts').map((x, i) => <button key={x} type="button" className={chip(me.mouth === i)} onClick={() => set('mouth', i)}>{x}</button>)}</Row>
          <Row title={t('av.hat')}>
            <button type="button" className={chip(!me.hat)} onClick={() => set('hat', 0)}>{t('av.none')}</button>
            <button type="button" className={chip(me.hat === 1)} onClick={() => set('hat', 1)}>{t('av.hatOn')}</button>
            {HATS.map((h, i) => <button key={h[0]} type="button" aria-label={`${t('av.hat')} ${i + 1}`} className={`w-9 h-9 rounded-full border-2 ${me.hat === 1 && me.hatColor === i ? 'border-ink' : 'border-line'}`} style={{ background: h[0] }} onClick={() => setMe((x) => ({ ...x, hat: 1, hatColor: i }))} />)}
          </Row>
          <Row title={t('av.acc')}>
            <button type="button" className={chip(!me.acc)} onClick={() => set('acc', 0)}>{t('av.none')}</button>
            <button type="button" className={chip(me.acc === 1)} onClick={() => set('acc', 1)}>{t('av.earring')}</button>
          </Row>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {onCancel && <button type="button" className="btn-outline min-h-11" onClick={onCancel}>{t('av.cancel')}</button>}
        <button type="button" className="btn-primary min-h-11 px-6" disabled={busy} onClick={() => onSave(spec)}>{t('av.save')}</button>
      </div>
    </div>
  )
}
