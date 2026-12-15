// 把普通 Coupang 商品链接换成你的 Partners 链接（官方 Open API 的 deeplink 接口）。
// 需要在 Supabase → Edge Functions → Secrets 里设置：
//   COUPANG_ACCESS_KEY、COUPANG_SECRET_KEY（在 Coupang Partners 后台「추가기능 → 파트너스 API」里拿）
// 只有网站管理员能调用。钥匙只存在 Supabase，不会出现在网页代码里。
import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const HOST = 'https://api-gateway.coupang.com'
const PATH = '/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink'

async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// 格式：yyMMdd'T'HHmmss'Z'（UTC）
function signedDate() {
  const d = new Date().toISOString() // 2026-12-15T05:10:00.000Z
  return d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10) + 'T' + d.slice(11, 13) + d.slice(14, 16) + d.slice(17, 19) + 'Z'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
  try {
    const ak = Deno.env.get('COUPANG_ACCESS_KEY'), sk = Deno.env.get('COUPANG_SECRET_KEY')
    if (!ak || !sk) return json({ error: 'not configured' }, 501)

    // 确认是管理员
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    })
    const { data: roles } = await sb.rpc('my_roles')
    const r = Array.isArray(roles) ? roles[0] : roles
    if (!r?.is_admin) return json({ error: 'admins only' }, 403)

    const { urls } = await req.json()
    const list = [...new Set((Array.isArray(urls) ? urls : []).filter((u: unknown) => typeof u === 'string' && /coupang\.com\//.test(u)))]
    if (!list.length) return json({ links: {} })

    const links: Record<string, string> = {}
    // 接口一次最多 20 个
    for (let i = 0; i < list.length; i += 20) {
      const chunk = list.slice(i, i + 20)
      const dt = signedDate()
      const signature = await hmacHex(sk, dt + 'POST' + PATH)
      const res = await fetch(HOST + PATH, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
          Authorization: `CEA algorithm=HmacSHA256, access-key=${ak}, signed-date=${dt}, signature=${signature}`,
        },
        body: JSON.stringify({ coupangUrls: chunk }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.rCode !== '0') return json({ error: data.rMessage || 'coupang ' + res.status, links }, 502)
      for (const x of data.data ?? []) if (x.originalUrl && x.shortenUrl) links[x.originalUrl] = x.shortenUrl
    }
    return json({ links })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
