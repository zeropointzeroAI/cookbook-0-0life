import { forwardRef } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { parseLine } from '../lib/ingredients.js'
import { scaleLine, scaleStep } from '../lib/scale.js'
import { enFirst } from './IngredientList.jsx'
import { swapLine, swapStep } from '../lib/allergy.js'

// 打印 / PDF 专用版面（照原版 PDF 的样式）：
// 品牌、标题「English | 中文」、信息行、居中图片、Ingredients，Method 紧跟其后（尽量一页放下）
// data-block 标记可以安全分页的块
const DIFF = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

const PrintSheet = forwardRef(function PrintSheet({ item, recipe, lines, steps, factor, servings, plan, mine, index, swapById }, ref) {
  const { lang } = useI18n()
  const [title, titleSub] = enFirst(item.title, lang)
  const cat = (item.categories ?? []).find((c) => c.slug !== 'no-sugar')
  const meta = [
    cat && (cat.name?.en || cat.name?.zh),
    recipe?.minutes && `${recipe.minutes} min`,
    recipe?.difficulty && DIFF[recipe.difficulty],
    servings && `serves ${servings}`,
  ].filter(Boolean).join(' · ')

  // 步骤文字：「我的版本」里把食材词换成替换品
  const fix = (x) => {
    const clean = x.replace(/​/g, '')
    const parts = mine && swapById?.size ? swapStep(clean, index, swapById) : [{ text: clean }]
    return parts.map((p) => (p.swapped ? p.text : scaleStep(p.text, factor).map((z) => z.text).join(''))).join('')
  }
  return (
    <div ref={ref} className="print-sheet" lang={lang}>
      <div className="ps-page1">
        <div data-block className="ps-head">
          <p className="ps-brand">0.0_Cook</p>
          <h1>{title}{titleSub && <> | {titleSub}</>}</h1>
          {meta && <p className="ps-meta">{meta}</p>}
          {item.cover_url && <img src={imgUrl(item.cover_url)} alt="" crossOrigin="anonymous" />}
        </div>

        {lines.length > 0 && (
          <section className="ps-ings">
            <h2 data-block>Ingredients</h2>
            <ul>
              {(() => { let row = -1; return lines.map((l, k) => {
                if (l && typeof l === 'object' && l.group) {
                  const [g1, g2] = enFirst(l.group, lang)
                  return <li key={k} data-block className="ps-group">{g1}{g2 && <span> {g2}</span>}</li>
                }
                const r = parseLine(l)
                row++
                // 「我的版本」：打印换好的食材
                const sw = mine && plan?.[row]?.swap ? swapLine(plan[row].swap, r, factor, lang) : null
                if (sw) {
                  const [a, b] = enFirst(sw.name, lang)
                  const amt = [sw.amount, sw.amount && sw.unit].filter(Boolean).join(' ')
                  return <li key={k} data-block>{amt && `${amt} `}{a}{b && ` / ${b}`}</li>
                }
                const [a, b] = enFirst({ en: r.en, zh: r.zh, ko: r.ko }, lang)
                const amt = [r.amount ? scaleLine(r.amount, factor) : '', r.unit].filter(Boolean).join(' ')
                return <li key={k} data-block>{amt && `${amt} `}{a}{b && ` / ${b}`}</li>
              }) })()}
            </ul>
          </section>
        )}
      </div>

      {steps.length > 0 && (
        <section className="ps-steps">
          <h2 data-block>Method</h2>
          <ol>
            {steps.map((s, k) => (
              <li key={k} data-block>
                <b>{k + 1}.</b> {fix(s[0])}{s[1] && <> {fix(s[1])}</>}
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

// 不缩小字号：保持参考 PDF 的大小（正文 11pt），放不下就自然排到下一页
export function fitSheet(el) {
  el.style.width = '190mm'
  return 1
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
