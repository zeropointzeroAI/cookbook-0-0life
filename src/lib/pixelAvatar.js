// 像素头像：16×16 格子。存进 profiles.avatar_url，格式：
//   pixel:fruit:apple                       → 水果默认头像
//   pixel:me:skin,hair,hairColor,eyes,mouth,acc,hat,hatColor → 自己捏的
// 没设置头像的人，按用户 id 固定挑一个水果（同一个人永远是同一个）

const INK = '#201914', W = '#FFFFFF', LEAF = '#6FAE5A', STEM = '#6B3E26'
export const FRUITS = [
  { k: 'apple', zh: '苹果', en: 'Apple', ko: '사과' }, { k: 'strawberry', zh: '草莓', en: 'Strawberry', ko: '딸기' },
  { k: 'peach', zh: '桃子', en: 'Peach', ko: '복숭아' }, { k: 'orange', zh: '橙子', en: 'Orange', ko: '오렌지' },
  { k: 'lemon', zh: '柠檬', en: 'Lemon', ko: '레몬' }, { k: 'pear', zh: '梨', en: 'Pear', ko: '배' },
  { k: 'avocado', zh: '牛油果', en: 'Avocado', ko: '아보카도' }, { k: 'watermelon', zh: '西瓜', en: 'Watermelon', ko: '수박' },
  { k: 'pineapple', zh: '菠萝', en: 'Pineapple', ko: '파인애플' }, { k: 'grape', zh: '葡萄', en: 'Grape', ko: '포도' },
]
export const SKIN = ['#F6D7BD', '#EBC09A', '#D69E74', '#A8714C', '#6E4A33']
export const HAIRC = ['#201914', '#6B3E26', '#C9883B', '#E6C77A', '#B44A3A']
export const HATS = [['#CA4B20', '#A63A17', '#E07A52'], ['#2B2420', '#14100D', '#5A4F47'], ['#2F4A7A', '#1E3256', '#5A78A8'], ['#5E8C3A', '#3F6624', '#8CB766'], ['#EFE3C8', '#CDBB98', '#FBF5E8']]
export const DEFAULT_ME = { skin: 1, hair: 0, hairColor: 1, eyes: 1, mouth: 0, acc: 0, hat: 0, hatColor: 0 }
const ME_KEYS = ['skin', 'hair', 'hairColor', 'eyes', 'mouth', 'acc', 'hat', 'hatColor']

const blank = () => Array.from({ length: 16 }, () => Array(16).fill(null))
const put = (g, x, y, c) => { if (x >= 0 && x < 16 && y >= 0 && y < 16) g[y][x] = c }
const rect = (g, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, c) }
const ell = (g, cx, cy, rx, ry, c, maxY) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1 && (maxY === undefined || y <= maxY)) put(g, x, y, c) } }
const face = (g, cy) => { put(g, 6, cy, INK); put(g, 9, cy, INK); put(g, 7, cy + 2, INK); put(g, 8, cy + 2, INK); put(g, 5, cy + 1, '#F59AA0'); put(g, 10, cy + 1, '#F59AA0') }

function fruitGrid(k) {
  const g = blank()
  if (k === 'apple') { ell(g, 8, 10, 5.6, 5.2, '#E5534B'); put(g, 5, 7, '#F28B82'); rect(g, 8, 3, 8, 5, STEM); put(g, 9, 3, LEAF); put(g, 10, 3, LEAF); put(g, 10, 2, LEAF); face(g, 9) }
  if (k === 'orange') { ell(g, 8, 9.8, 5.4, 5.4, '#F29A38'); put(g, 4, 12, '#E07F1F'); put(g, 11, 7, '#E07F1F'); put(g, 10, 13, '#E07F1F'); put(g, 8, 4, LEAF); put(g, 9, 3, LEAF); put(g, 5, 7, '#F7BE7E'); face(g, 9) }
  if (k === 'strawberry') { ell(g, 8, 8.4, 5.6, 4.4, '#E8505B'); ell(g, 8, 10.2, 4.2, 5, '#E8505B'); [[4, 9], [11, 9], [6, 12], [9, 13], [11, 11], [4, 7]].forEach((p) => put(g, p[0], p[1], '#F6E3A1')); rect(g, 5, 4, 10, 4, '#5FA052'); put(g, 4, 5, '#5FA052'); put(g, 11, 5, '#5FA052'); put(g, 7, 3, '#5FA052'); put(g, 8, 3, '#5FA052'); face(g, 8) }
  if (k === 'peach') { ell(g, 8, 10, 5.6, 5.2, '#F4A6A0'); put(g, 8, 6, '#E58A84'); put(g, 8, 7, '#E58A84'); put(g, 5, 8, '#F9CBC5'); put(g, 8, 4, STEM); put(g, 8, 5, STEM); put(g, 9, 4, LEAF); put(g, 10, 4, LEAF); put(g, 10, 3, LEAF); face(g, 10) }
  if (k === 'lemon') { ell(g, 8, 10, 6.2, 4.4, '#F2D15A'); put(g, 1, 10, '#F2D15A'); put(g, 14, 10, '#F2D15A'); put(g, 5, 8, '#F8E79A'); put(g, 9, 5, LEAF); put(g, 10, 5, LEAF); face(g, 9) }
  if (k === 'pear') { ell(g, 8, 6.8, 3.1, 3.1, '#A8C96A'); ell(g, 8, 11, 5, 4.2, '#A8C96A'); rect(g, 8, 2, 8, 3, STEM); put(g, 9, 2, LEAF); put(g, 10, 2, LEAF); put(g, 6, 6, '#CFE29C'); face(g, 10) }
  if (k === 'avocado') { ell(g, 8, 9.6, 4.9, 6.1, '#5E8C3A'); ell(g, 8, 9.8, 3.9, 5.1, '#D9E59A'); ell(g, 8, 12.3, 1.7, 1.7, '#8A5A3A'); face(g, 7) }
  if (k === 'watermelon') { ell(g, 8, 5.5, 6.6, 6.8, '#5FA052', 15); ell(g, 8, 5.5, 5.6, 5.8, '#EF6461', 15); for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) g[y][x] = null; put(g, 4, 9, INK); put(g, 11, 9, INK); put(g, 8, 10, INK); face(g, 6) }
  if (k === 'pineapple') { ell(g, 8, 10.4, 4.7, 5.4, '#F2C14E'); [[5, 9], [11, 9], [6, 13], [10, 13], [8, 14]].forEach((p) => put(g, p[0], p[1], '#D99A2B')); [[8, 1], [7, 2], [8, 2], [9, 2], [6, 3], [8, 3], [10, 3], [5, 4], [7, 4], [8, 4], [9, 4], [11, 4]].forEach((p) => put(g, p[0], p[1], '#5FA052')); face(g, 9) }
  if (k === 'grape') { [[6, 6.4], [9.6, 6.4], [4.6, 9.2], [8, 9.2], [11.4, 9.2], [6.2, 12], [9.8, 12], [8, 14.4]].forEach((p, i) => ell(g, p[0], p[1], 1.95, 1.95, i % 2 ? '#7A57B0' : '#9A78CC')); ell(g, 8, 9.2, 3.2, 2.4, '#9A78CC'); put(g, 8, 3, STEM); put(g, 8, 4, STEM); put(g, 9, 3, LEAF); put(g, 10, 3, LEAF); put(g, 10, 2, LEAF); face(g, 8) }
  return g
}

function meGrid(S) {
  const g = blank(), sk = SKIN[S.skin] ?? SKIN[1], hc = HAIRC[S.hairColor] ?? HAIRC[1]
  if (S.hair === 1) { rect(g, 3, 5, 4, 13, hc); rect(g, 11, 5, 12, 13, hc) }
  ell(g, 8, 9.4, 4.7, 5.2, sk); put(g, 3, 9, sk); put(g, 12, 9, sk); put(g, 3, 10, sk); put(g, 12, 10, sk)
  if (S.hair === 0 || S.hair === 1 || S.hair === 2) { ell(g, 8, 6.4, 5.4, 4.2, hc, 5); rect(g, 3, 5, 3, 7, hc); rect(g, 12, 5, 12, 7, hc) }
  if (S.hair === 2 && !S.hat) ell(g, 8, 1.9, 2.2, 1.7, hc)
  if (S.hair === 3) rect(g, 4, 4, 11, 4, hc)
  if (S.hat === 1) { const [hm, hd, hl] = HATS[S.hatColor] ?? HATS[0]; ell(g, 8, 5.6, 5.3, 3.6, hm, 5); rect(g, 4, 3, 11, 3, hm); put(g, 8, 2, hd); put(g, 7, 3, hl); put(g, 6, 4, hl); rect(g, 4, 6, 12, 6, hd); rect(g, 10, 7, 15, 7, hd); rect(g, 13, 6, 15, 6, hd) }
  if (S.eyes === 0) { put(g, 6, 9, INK); put(g, 9, 9, INK) }
  if (S.eyes === 1) { rect(g, 5, 8, 6, 9, INK); rect(g, 9, 8, 10, 9, INK); put(g, 5, 8, W); put(g, 9, 8, W) }
  if (S.eyes === 2) { rect(g, 5, 9, 6, 9, INK); rect(g, 9, 9, 10, 9, INK) }
  if (S.mouth === 0) { put(g, 6, 11, INK); put(g, 9, 11, INK); rect(g, 7, 12, 8, 12, INK) }
  if (S.mouth === 1) rect(g, 7, 12, 8, 12, INK)
  if (S.mouth === 2) rect(g, 7, 11, 8, 12, '#B44A3A')
  put(g, 5, 11, '#E9A08F'); put(g, 10, 11, '#E9A08F')
  if (S.acc === 1) { put(g, 3, 11, '#E2B53E'); put(g, 12, 11, '#E2B53E') }
  return g
}

// 字符串 → 稳定的数字（同一个 id 永远得到同一个水果）
function hash(s) { let h = 0; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
export const defaultFruit = (userId) => FRUITS[hash(userId) % FRUITS.length].k

export const isPixel = (u) => typeof u === 'string' && u.startsWith('pixel:')
export const fruitSpec = (k) => `pixel:fruit:${k}`
export const meSpec = (S) => `pixel:me:${ME_KEYS.map((k) => S[k] ?? DEFAULT_ME[k]).join(',')}`
export function parseSpec(u) {
  if (!isPixel(u)) return null
  const [, kind, v] = u.split(':')
  if (kind === 'fruit') return { kind, fruit: FRUITS.some((f) => f.k === v) ? v : 'apple' }
  if (kind === 'me') { const n = String(v || '').split(',').map(Number); return { kind, me: Object.fromEntries(ME_KEYS.map((k, i) => [k, Number.isFinite(n[i]) ? n[i] : DEFAULT_ME[k]])) } }
  return null
}

// 画成 SVG（矢量，任何尺寸都清晰；结果缓存）
const cache = new Map()
export function pixelSVG(spec, userId) {
  const key = spec || `default:${userId}`
  if (cache.has(key)) return cache.get(key)
  const p = parseSpec(spec) || { kind: 'fruit', fruit: defaultFruit(userId) }
  const g = p.kind === 'me' ? meGrid(p.me) : fruitGrid(p.fruit)
  let rects = ''
  g.forEach((row, y) => row.forEach((c, x) => { if (c) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>` }))
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 20 20" shape-rendering="crispEdges"><rect x="-2" y="-2" width="20" height="20" fill="#F6F1EA"/>${rects}</svg>`)}`
  cache.set(key, url)
  return url
}
