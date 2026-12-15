// 菜谱成本：按「用量 ÷ 整包量 × 价格」估算这道菜实际用掉的钱。
// 重量和体积统一换算成 g（1 ml 当 1 g 算），个数单独算。

const MASS = {
  g: 1, gram: 1, grams: 1, '克': 1, '그램': 1,
  kg: 1000, '公斤': 1000, '千克': 1000, '킬로': 1000,
  mg: 0.001,
  ml: 1, '毫升': 1, '밀리리터': 1, cc: 1,
  l: 1000, '升': 1000, '리터': 1000,
  tsp: 5, teaspoon: 5, teaspoons: 5, '小勺': 5, '茶匙': 5, '작은술': 5, '티스푼': 5,
  tbsp: 15, tablespoon: 15, tablespoons: 15, '勺': 15, '大勺': 15, '汤匙': 15, '큰술': 15, '숟가락': 15, '스푼': 15,
  cup: 240, cups: 240, '杯': 240, '컵': 200,
  oz: 28.35, lb: 453.6,
}
const COUNT = new Set(['', 'piece', 'pieces', 'pc', 'pcs', 'ea', 'sheet', 'sheets', 'slice', 'slices', 'egg', 'eggs', 'clove', 'cloves',
  '个', '個', '片', '张', '張', '只', '颗', '顆', '根', '块', '塊', '개', '장', '쪽', '알', '매', '조각', '입'])

const FRACTIONS = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 }

// "1 1/2" "1/2" "½" "1-2" "0.25" → 数字（范围取中间值）
export function parseAmount(raw) {
  let s = String(raw ?? '').replace(/[½⅓⅔¼¾⅛]/g, (c) => ` ${FRACTIONS[c]}`).trim()
  if (!s) return null
  const range = s.match(/^([\d.\s/]+)\s*[-–~～]\s*([\d.\s/]+)$/)
  if (range) { const a = parseAmount(range[1]), b = parseAmount(range[2]); return a != null && b != null ? (a + b) / 2 : a ?? b }
  let total = 0, any = false
  for (const part of s.split(/\s+/)) {
    const f = part.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/)
    if (f) { total += Number(f[1]) / Number(f[2]); any = true; continue }
    if (/^\d+(?:\.\d+)?$/.test(part)) { total += Number(part); any = true; continue }
    return any ? total : null
  }
  return any ? total : null
}

// 数量 + 单位 → { kind: 'mass' | 'count', value }
export function toBase(amount, unit) {
  const n = typeof amount === 'number' ? amount : parseAmount(amount)
  if (n == null || n <= 0) return null
  const u = String(unit ?? '').trim().toLowerCase().replace(/\.$/, '')
  if (u in MASS) return { kind: 'mass', value: n * MASS[u] }
  if (COUNT.has(u)) return { kind: 'count', value: n }
  return null
}

// 从商品名或「包装量」里读出整包有多少：
// "200g, 2개" → 400 g；"1kg" → 1000 g；"10개입" / "10 pieces" / "10个" → 10 个
export function parsePackage(text) {
  const s = String(text ?? '').toLowerCase()
  if (!s) return null
  const w = s.match(/(\d+(?:\.\d+)?)\s*(kg|g|mg|ml|l|克|公斤|千克|毫升|升)(?![a-z])/)
  // 「N개입 / N입 / N pieces / N매」= 一包里有几个；单独的「N개」在 Coupang 名字里通常是「买几包」
  const inner = s.match(/(\d+)\s*(개입|입|매입|매|pieces|pcs|片装|个装|片|张)(?![a-z])/)
  const packs = s.match(/(?:,|\s|x|×)\s*(\d+)\s*(개|包|袋|盒|packs?)(?![a-z입])/)
  const k = packs ? Number(packs[1]) : 1
  if (w) {
    const unitMap = { kg: 1000, g: 1, mg: 0.001, ml: 1, l: 1000, '克': 1, '公斤': 1000, '千克': 1000, '毫升': 1, '升': 1000 }
    return { kind: 'mass', value: Number(w[1]) * unitMap[w[2]] * k }
  }
  if (inner) return { kind: 'count', value: Number(inner[1]) * k }
  const plain = s.match(/^\s*(\d+(?:\.\d+)?)\s*(个|개|pieces?|pcs)?\s*$/)
  if (plain) return { kind: 'count', value: Number(plain[1]) }
  if (packs) return { kind: 'count', value: k }
  return null
}

// 一行食材的成本
// line: { amount, unit }；product: 规范化后的商品（含 title、product.price、product.specs）；packageGrams: 食材页里填的包装克数
export function lineCost({ amount, unit, factor = 1, product, packageGrams, titleText }) {
  const price = Number(product?.product?.price)
  if (!price) return { status: 'noPrice' }
  const used = toBase(amount, unit)
  if (!used) return { status: 'noAmount', price }
  // 依次看：手动填的包装量 → 食材页的包装克数 → 商品名；取单位能对上的那个
  const candidates = [
    parsePackage(product?.product?.specs?.package),
    packageGrams ? { kind: 'mass', value: Number(packageGrams) } : null,
    parsePackage(titleText),
  ]
  const pack = candidates.find((c) => c && c.kind === used.kind && c.value > 0)
  if (!pack) return { status: 'noPackage', price }
  const share = (used.value * factor) / pack.value
  // 用量超过一整包时，要买好几包
  const packs = Math.max(1, Math.ceil(share - 1e-9))
  return { status: 'ok', price, share, cost: price * share, packs }
}
