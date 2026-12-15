// 把粘贴进来的文字整理成商品列表。支持三种：
// 1. Coupang「주문목록」页面全选复制的文字
// 2. 表格复制（Tab 分隔）
// 3. 每行「名称 | 价格 | 链接」
const URL_RE = /https?:\/\/[^\s|]+/i
const PRICE_LINE_RE = /^(?:₩\s*)?(\d{1,3}(?:,\d{3})+|\d{3,})\s*원/
// 订单页上这些都是按钮或状态文字，不是商品名
const NOISE = /(주문|배송|도착|장바구니|조회|교환|반품|리뷰|상세|취소|구매\s*확정|판매자|문의|로켓|쿠폰|적립|결제|합계|총\s*금액|할인|영수증|재구매|삭제|더보기|선물|와우|회원|안내|고객센터|검색|페이지|전체|기간|개월|년\s*\d|^\d+\s*개$)/
const DATE = /^\s*\d{4}[.\-/\s]+\d{1,2}[.\-/\s]+\d{1,2}|^\d{1,2}\/\d{1,2}\s*\(/

export const toNumber = (s) => (s == null || s === '' ? null : Number(String(s).replace(/[^\d.]/g, '')) || null)

// 商品名是哪种语言
export function langOf(name) {
  if (/[가-힣]/.test(name)) return 'ko'
  if (/[㐀-鿿]/.test(name)) return 'zh'
  return 'en'
}

function fromColumns(cells) {
  const row = { name: '', price: null, url: '', image: '' }
  for (const raw of cells) {
    const c = raw.trim()
    if (!c) continue
    const u = c.match(URL_RE)
    if (u) {
      if (/\.(jpe?g|png|webp|gif)(\?|$)/i.test(u[0]) || /thumbnail|image\d*\.coupangcdn/i.test(u[0])) row.image = u[0]
      else row.url = u[0]
    } else if (row.price == null && /^(₩\s*)?[\d,]+\s*(원|won)?$/i.test(c)) row.price = toNumber(c)
    else if (!row.name) row.name = c
  }
  return row.name ? row : null
}

function fromOrderPage(lines) {
  const out = []
  let cur = null
  for (const line of lines) {
    const u = line.match(URL_RE)
    if (u) { if (cur && !cur.url) cur.url = u[0]; continue }
    const p = line.match(PRICE_LINE_RE)
    if (p) { if (cur && cur.price == null) cur.price = toNumber(p[1]); continue }
    if (line.length < 6 || DATE.test(line) || NOISE.test(line) || !/[A-Za-z가-힣㐀-鿿]/.test(line)) continue
    cur = { name: line, price: null, url: '', image: '' }
    out.push(cur)
  }
  return out
}

export function parseProducts(text) {
  const lines = text.split(/\r?\n/).map((s) => s.replace(/\s+$/, '')).filter((s) => s.trim())
  if (!lines.length) return []
  const structured = lines.filter((l) => l.includes('\t') || l.includes('|')).length >= Math.ceil(lines.length / 2)
  const rows = structured
    ? lines.map((l) => fromColumns(l.split(l.includes('\t') ? '\t' : '|')))
    : fromOrderPage(lines.map((l) => l.trim()))
  // 同一个名字只留一个
  const seen = new Set()
  return rows.filter(Boolean).filter((r) => {
    const k = r.name.replace(/\s+/g, ' ').toLowerCase()
    if (seen.has(k)) return false
    seen.add(k); return true
  })
}

// 普通 Coupang 商品链接（还不是 Partners 短链）
export const isPlainCoupang = (url) => /coupang\.com\//i.test(url || '') && !/link\.coupang\.com\//i.test(url || '')

