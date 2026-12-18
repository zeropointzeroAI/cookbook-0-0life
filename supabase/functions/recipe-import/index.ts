// 从菜谱网址读出菜谱：大多数菜谱网站都在网页里放了一份标准格式的数据（schema.org/Recipe，JSON-LD），
// 这里只是把它读出来整理好，不用 AI，不花钱。
// 网页在浏览器里不能直接读别的网站（跨域限制），所以由这个小服务代读。
// 需要登录才能用；只读 http/https 网址；图片一起带回来（base64），前端再上传到自己的图片库。
import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// 只允许公网地址（挡掉 localhost、内网 IP）
function okUrl(raw: string) {
  try {
    const u = new URL(raw)
    if (!/^https?:$/.test(u.protocol)) return null
    const h = u.hostname
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return null
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h.includes(':')) return null
    return u
  } catch { return null }
}

const decode = (s: string) => s
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#039;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/\s+/g, ' ').replace(/\s+([.,!?;:，。！？；：])/g, '$1').trim()

const isType = (o: any, t: string) => o && (o['@type'] === t || (Array.isArray(o['@type']) && o['@type'].includes(t)))

// 在所有 JSON-LD 里找 Recipe（可能嵌在 @graph 或数组里）
function findRecipe(node: any): any {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) { for (const n of node) { const r = findRecipe(n); if (r) return r } return null }
  if (isType(node, 'Recipe')) return node
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement']) {
    const r = findRecipe(node[k]); if (r) return r
  }
  return null
}

// PT1H30M → 90
function minutesOf(d?: string) {
  if (!d || typeof d !== 'string') return null
  const m = d.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i)
  if (!m) return null
  const v = (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 60 + Number(m[3] || 0)
  return v || null
}

function stepsOf(ins: any): string[] {
  if (!ins) return []
  if (typeof ins === 'string') return ins.split(/\n+|(?<=\.)\s+(?=\d+\.)/).map(decode).filter(Boolean)
  if (Array.isArray(ins)) return ins.flatMap(stepsOf)
  if (isType(ins, 'HowToSection')) return stepsOf(ins.itemListElement)
  if (ins.text) return [decode(String(ins.text))]
  if (ins.name) return [decode(String(ins.name))]
  return []
}

function imageOf(img: any): string | null {
  if (!img) return null
  if (typeof img === 'string') return img
  if (Array.isArray(img)) return imageOf(img[0])
  return img.url || img.contentUrl || null
}

function langOf(r: any, html: string, text: string) {
  const l = String(r.inLanguage || (html.match(/<html[^>]*\blang=["']?([a-zA-Z-]+)/i)?.[1] ?? '')).toLowerCase()
  if (l.startsWith('ko') || /[가-힣]/.test(text)) return 'ko'
  if (l.startsWith('zh') || /[㐀-鿿]/.test(text)) return 'zh'
  return 'en'
}

async function fetchImage(src: string, base: URL) {
  try {
    const u = okUrl(new URL(src, base).href)
    if (!u) return null
    const res = await fetch(u, { headers: { 'User-Agent': UA, Referer: base.origin }, signal: AbortSignal.timeout(10000) })
    const type = res.headers.get('content-type') || ''
    if (!res.ok || !type.startsWith('image/')) return null
    const buf = new Uint8Array(await res.arrayBuffer())
    if (buf.length > 6_000_000) return null
    let bin = ''
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
    return { type: type.split(';')[0], base64: btoa(bin) }
  } catch { return null }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    // 必须是登录用户
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    })
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return json({ error: 'login required' }, 401)

    const { url } = await req.json().catch(() => ({}))
    const target = okUrl(String(url || '').trim())
    if (!target) return json({ error: 'bad url' }, 400)

    const res = await fetch(target, {
      headers: { 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml', 'Accept-Language': 'en,zh;q=0.9,ko;q=0.8' },
      redirect: 'follow', signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return json({ error: `page ${res.status}` }, 502)
    const html = (await res.text()).slice(0, 3_000_000)

    let recipe: any = null
    for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try { recipe = findRecipe(JSON.parse(m[1].trim())); if (recipe) break } catch { /* 有的网站 JSON 写坏了，跳过 */ }
    }
    if (!recipe) return json({ error: 'no recipe data' }, 422)

    const title = decode(String(recipe.name || ''))
    const summary = decode(String(recipe.description || '')).slice(0, 400)
    const ingredients = (Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : recipe.ingredients || [])
      .map((s: unknown) => decode(String(s))).filter(Boolean)
    const steps = stepsOf(recipe.recipeInstructions)
    const yieldRaw = Array.isArray(recipe.recipeYield) ? recipe.recipeYield[0] : recipe.recipeYield
    const servings = Number(String(yieldRaw ?? '').match(/\d+/)?.[0]) || null
    const cuisineRaw = Array.isArray(recipe.recipeCuisine) ? recipe.recipeCuisine[0] : recipe.recipeCuisine
    const img = imageOf(recipe.image)
    const catRaw = [recipe.recipeCategory, recipe.keywords].flat().filter(Boolean).join(', ')

    return json({
      source: target.href,
      lang: langOf(recipe, html, title + ingredients.join(' ')),
      title, summary, ingredients, steps, servings,
      minutes: minutesOf(recipe.totalTime) ?? ((minutesOf(recipe.prepTime) ?? 0) + (minutesOf(recipe.cookTime) ?? 0) || null),
      cuisine: cuisineRaw ? decode(String(cuisineRaw)).toLowerCase() : null,
      category: catRaw ? decode(catRaw).slice(0, 200) : null,
      image: img ? await fetchImage(img, target) : null,
    })
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500)
  }
})
