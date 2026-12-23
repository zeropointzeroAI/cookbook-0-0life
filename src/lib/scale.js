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

// 步骤文字里的份量跟着人数换算：只换带「份量单位」的数字（200g、2 汤勺、1 cup、3个），
// 温度、时间、尺寸（180°C、20 分钟、2cm）不动。返回片段 [{ text, scaled }]
const STEP_UNIT = String.raw`kg|mg|ml|g|l|tbsp|tsp|cups?|千克|公斤|毫升|克|升|汤匙|汤勺|大勺|小勺|茶匙|勺|杯|个|颗|瓣|개|큰술|작은술|컵|스푼|g`
const STEP_NUM = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔]`
const STEP_RE = new RegExp(String.raw`(^|[^\w.])((?:${STEP_NUM})(?:\s*[-–~～]\s*(?:${STEP_NUM}))?)(\s*)(${STEP_UNIT})(?![a-zA-Z])`, 'gi')
export function scaleStep(text, factor) {
  if (!text || !factor || factor === 1) return [{ text }]
  const out = []
  let pos = 0
  for (const m of text.matchAll(STEP_RE)) {
    const start = m.index + m[1].length
    if (start > pos) out.push({ text: text.slice(pos, start) })
    const nums = m[2].replace(new RegExp(STEP_NUM, 'g'), (n) => format(parse(n) * factor))
    out.push({ text: nums + m[3] + m[4], scaled: true })
    pos = start + m[2].length + m[3].length + m[4].length
  }
  if (pos < text.length) out.push({ text: text.slice(pos) })
  return out
}
