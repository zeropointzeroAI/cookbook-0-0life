// 按份量换算食材行开头的数量："300 g beef" ×1.5 → "450 g beef"
// 支持整数、小数、分数（1/2）、带分数（1 1/2）和 ½ ¼ ¾ ⅓ ⅔
const VULGAR = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }
const LEAD = /^([\s​]*)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔])/

export function parseAmount(s) {
  return parse(String(s ?? ""))
}
function parse(s) {
  s = s.trim()
  if (VULGAR[s] != null) return VULGAR[s]
  if (/^\d+\s+\d+\/\d+$/.test(s)) { const [w, f] = s.split(/\s+/); const [a, b] = f.split('/'); return +w + a / b }
  if (/^\d+\/\d+$/.test(s)) { const [a, b] = s.split('/'); return a / b }
  return parseFloat(s)
}

function format(n) {
  if (n >= 10) return String(Math.round(n))
  const fr = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔']]
  const whole = Math.floor(n), rest = n - whole
  for (const [v, s] of fr) if (Math.abs(rest - v) < 0.02) return whole ? `${whole}${s}` : s
  return String(Math.round(n * 10) / 10)
}

export function scaleLine(line, factor) {
  if (factor === 1 || !line) return line
  return line.replace(LEAD, (_, pre, num) => pre + format(parse(num) * factor))
}

// 把 "300 g ground beef / 牛肉糜" 拆成英文和中文两部分（旧站的双语写法）
export function splitBilingual(line) {
  const clean = line.replace(/​/g, '').trim()
  const m = clean.match(/^(.*?)(?:\s+\/\s*|\s*[／]\s*)(?=[^/]*[㐀-鿿])(.*)$/)
  return m ? { main: m[1].trim(), sub: m[2].trim() } : { main: clean, sub: '' }
}
