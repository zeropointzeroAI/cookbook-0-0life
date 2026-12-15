import { forwardRef } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { imgUrl } from '../lib/api.js'
import { parseLine } from '../lib/ingredients.js'
import { scaleLine } from '../lib/scale.js'
import { enFirst } from './IngredientList.jsx'

// 打印 / PDF 专用的紧凑版面：A4 宽 190mm，目标 2 页以内
// data-block 标记可以安全分页的块（PDF 切页时用）
const PrintSheet = forwardRef(function PrintSheet({ item, recipe, lines, steps, factor, servings }, ref) {
  const { t, lang, pick } = useI18n()
  const [title, titleSub] = enFirst(item.title, lang)
  const summary = pick(item.summary)

  // 食材按小组拆开
  const groups = []
  for (const l of lines) {
    if (l && typeof l === 'object' && l.group) { groups.push({ name: enFirst(l.group, lang), rows: [] }); continue }
    if (!groups.length) groups.push({ name: null, rows: [] })
    groups[groups.length - 1].rows.push(parseLine(l))
  }
  const rowName = (r) => {
    const obj = { en: r.en, zh: r.zh, ko: r.ko }
    return enFirst(obj, lang)
  }
  const meta = [
    recipe?.minutes && `${recipe.minutes} min`,
    recipe?.difficulty && t(`difficulty.${recipe.difficulty}`),
    servings && `${t('recipe.servings')} ${servings}`,
  ].filter(Boolean).join(' · ')

  return (
    <div ref={ref} className="print-sheet" lang={lang}>
      <div data-block className="ps-head">
        {item.cover_url && <img src={imgUrl(item.cover_url)} alt="" crossOrigin="anonymous" />}
        <div>
          <p className="ps-brand">0.0 Cook</p>
          <h1>{title}</h1>
          {titleSub && <p className="ps-sub">{titleSub}</p>}
          {summary && <p className="ps-summary">{summary}</p>}
          {meta && <p className="ps-meta">{meta}</p>}
        </div>
      </div>

      {groups.length > 0 && (
        <section data-block className="ps-ings">
          <h2>{t('recipe.ingredientList')}</h2>
          <div className="ps-cols">
            {groups.map((g, gi) => (
              <div key={gi} className="ps-group">
                {g.name && <h3>{g.name[0]}{g.name[1] && <span> {g.name[1]}</span>}</h3>}
                <ul>
                  {g.rows.map((r, k) => {
                    const [a, b] = rowName(r)
                    return (
                      <li key={k}>
                        <span className="ps-amt">{r.amount ? scaleLine(r.amount, factor) : ''}{r.unit ? ` ${r.unit}` : ''}</span>
                        <span>{a}{b && <em> {b}</em>}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {steps.length > 0 && (
        <section className="ps-steps">
          <h2 data-block>{t('recipe.method')}</h2>
          <ol>
            {steps.map((s, k) => (
              <li key={k} data-block>
                <span className="ps-num">{k + 1}</span>
                <div>
                  <p>{s[0].replace(/​/g, '')}</p>
                  {s[1] && <p className="ps-native">{s[1].replace(/​/g, '')}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
      <p data-block className="ps-foot">zeropointzeroai.github.io/cookbook-0-0life</p>
    </div>
  )
})

export default PrintSheet

// A4：210 × 297mm，四边各留 10mm → 内容区 190 × 277mm（96dpi 下的像素）
export const MM = 96 / 25.4
const PAGE_H = 277 * MM

// 让版面落在 pages 页以内：太长就把版面放宽、再整体缩小（最小 80%）。
// 返回缩放比例 s；此时版面宽度是 190/s mm，缩小 s 倍后正好 190mm 宽。
export function fitSheet(el, pages = 2) {
  let s = 1
  for (let i = 0; i < 3; i++) {
    el.style.width = `${190 / s}mm`
    const h = el.scrollHeight * s
    const max = PAGE_H * pages * 0.97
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
    const breaks = [0]
    while (total - breaks[breaks.length - 1] > pageH) {
      const start = breaks[breaks.length - 1]
      const ok = cuts.filter((c) => c > start + 40 && c <= start + pageH)
      breaks.push(ok.length ? Math.max(...ok) : start + pageH)
    }
    breaks.push(total)

    const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    const k = canvas.height / total
    const mmPerPx = 190 / canvas.width
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    for (let i = 0; i < breaks.length - 1; i++) {
      const y0 = Math.round(breaks[i] * k), y1 = Math.round(breaks[i + 1] * k)
      if (y1 - y0 < 4) continue
      const part = document.createElement('canvas')
      part.width = canvas.width; part.height = y1 - y0
      part.getContext('2d').drawImage(canvas, 0, y0, canvas.width, y1 - y0, 0, 0, canvas.width, y1 - y0)
      if (i > 0) pdf.addPage()
      pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', 10, 10, 190, (y1 - y0) * mmPerPx)
    }
    pdf.save(filename)
    return breaks.length - 1
  } finally {
    el.classList.remove('is-capturing')
    resetSheet(el)
  }
}
