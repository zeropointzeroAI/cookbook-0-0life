import { forwardRef } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { parseLine } from '../lib/ingredients.js'
import { scaleLine } from '../lib/scale.js'
import { enFirst } from './IngredientList.jsx'

// 打印 / PDF 专用版面（照原版 PDF 的样式）：
// 第 1 页：品牌、标题「English | 中文」、信息行、居中图片、Ingredients
// 第 2 页：Method（每步英文在前、中文/韩文紧跟其后）
// data-block 标记可以安全分页的块；data-page 标记必须另起一页的块
const DIFF = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

const PrintSheet = forwardRef(function PrintSheet({ item, recipe, lines, steps, factor, servings }, ref) {
  const { lang } = useI18n()
  const [title, titleSub] = enFirst(item.title, lang)
  const cat = (item.categories ?? []).find((c) => c.slug !== 'no-sugar')
  const meta = [
    cat && (cat.name?.en || cat.name?.zh),
    recipe?.minutes && `${recipe.minutes} min`,
    recipe?.difficulty && DIFF[recipe.difficulty],
    servings && `serves ${servings}`,
  ].filter(Boolean).join(' · ')

  return (
    <div ref={ref} className="print-sheet" lang={lang}>
      <div className="ps-page1">
        <div data-block className="ps-head">
          <p className="ps-brand">0.0 Cook · 零点生活</p>
          <h1>{title}{titleSub && <> | {titleSub}</>}</h1>
          {meta && <p className="ps-meta">{meta}</p>}
          {item.cover_url && <img src={imgUrl(item.cover_url)} alt="" crossOrigin="anonymous" />}
        </div>

        {lines.length > 0 && (
          <section className="ps-ings">
            <h2 data-block>Ingredients</h2>
            <ul>
              {lines.map((l, k) => {
                if (l && typeof l === 'object' && l.group) {
                  const [g1, g2] = enFirst(l.group, lang)
                  return <li key={k} data-block className="ps-group">{g1}{g2 && <span> {g2}</span>}</li>
                }
                const r = parseLine(l)
                const [a, b] = enFirst({ en: r.en, zh: r.zh, ko: r.ko }, lang)
                const amt = [r.amount ? scaleLine(r.amount, factor) : '', r.unit].filter(Boolean).join(' ')
                return <li key={k} data-block>{amt && `${amt} `}{a}{b && ` / ${b}`}</li>
              })}
            </ul>
          </section>
        )}
      </div>

      {steps.length > 0 && (
        <section className="ps-steps" data-page>
          <h2 data-block>Method</h2>
          <ol>
            {steps.map((s, k) => (
              <li key={k} data-block>
                <b>{k + 1}.</b> {s[0].replace(/​/g, '')}{s[1] && <> {s[1].replace(/​/g, '')}</>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
})

export default PrintSheet

// A4：210 × 297mm，四边各留 10mm → 内容区 190 × 277mm（96dpi 下的像素）
export const MM = 96 / 25.4
const PAGE_H = 277 * MM

// 让版面落在 pages 页以内：太长就把版面放宽、再整体缩小（最小 80%）。
// 返回缩放比例 s；此时版面宽度是 190/s mm，缩小 s 倍后正好 190mm 宽。
export function fitSheet(el) {
  const parts = [el.querySelector('.ps-page1'), el.querySelector('[data-page]')].filter(Boolean)
  let s = 1
  for (let i = 0; i < 3; i++) {
    el.style.width = `${190 / s}mm`
    const h = Math.max(...parts.map((p) => p.scrollHeight)) * s
    const max = PAGE_H * 0.97
    if (h <= max) break
    s = Math.max(0.8, s * (max / h))
    if (s === 0.8) { el.style.width = `${190 / s}mm`; break }
  }
  return s
}

export function resetSheet(el) {
  el.style.width = ''
  el.style.zoom = ''
}

// 打印：先排好版、缩放，再调出浏览器的打印窗口
export function printSheet(el) {
  const s = fitSheet(el)
  el.style.zoom = String(s)
  const done = () => { resetSheet(el); window.removeEventListener('afterprint', done) }
  window.addEventListener('afterprint', done)
  window.print()
}

// 保存 PDF：把版面画成图片，在 data-block 之间找分页点，每页一张 A4
export async function saveSheetPdf(el, filename) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])
  el.classList.add('is-capturing')
  try {
    const s = fitSheet(el)
    const top = el.getBoundingClientRect().top
    const total = el.scrollHeight
    const pageH = PAGE_H / s // 一页能放多少「未缩放」像素
    // 每个块的上边缘都是安全的分页点：下一页从一个完整的块开始
    const cuts = [...el.querySelectorAll('[data-block]')].map((b) => Math.floor(b.getBoundingClientRect().top - top) - 2)
    const forced = [...el.querySelectorAll('[data-page]')].map((b) => Math.floor(b.getBoundingClientRect().top - top))
    const breaks = [0]
    for (;;) {
      const start = breaks[breaks.length - 1]
      const nextForced = forced.find((f) => f > start + 40)
      const limit = Math.min(start + pageH, nextForced ?? Infinity)
      if (limit >= total) break
      if (nextForced != null && nextForced <= start + pageH) { breaks.push(nextForced); continue }
      const ok = cuts.filter((c) => c > start + 40 && c <= limit)
      breaks.push(ok.length ? Math.max(...ok) : limit)
    }
    breaks.push(total)

    const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    const k = canvas.height / total
    const mmPerPx = 190 / canvas.width
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    const pages = breaks.length - 1
    for (let i = 0; i < pages; i++) {
      const y0 = Math.round(breaks[i] * k), y1 = Math.round(breaks[i + 1] * k)
      if (y1 - y0 < 4) continue
      const part = document.createElement('canvas')
      part.width = canvas.width; part.height = y1 - y0
      part.getContext('2d').drawImage(canvas, 0, y0, canvas.width, y1 - y0, 0, 0, canvas.width, y1 - y0)
      if (i > 0) pdf.addPage()
      // 超出页面高度时整页略微缩小，保证底部不被切掉
      let w = 190, h = (y1 - y0) * mmPerPx
      if (h > 275) { w = w * (275 / h); h = 275 }
      pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', 10 + (190 - w) / 2, 10, w, h)
      pdf.setFontSize(8); pdf.setTextColor(120)
      pdf.text(`${i + 1} / ${pages}`, 105, 292, { align: 'center' })
    }
    pdf.save(filename)
    return breaks.length - 1
  } finally {
    el.classList.remove('is-capturing')
    resetSheet(el)
  }
}
