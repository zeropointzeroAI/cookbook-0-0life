// AI 翻译（可选功能）：把菜谱里的文字翻成中 / 英 / 韩。
// 需要在 Supabase 的 Edge Function Secrets 里设置 ANTHROPIC_API_KEY。
// 只有登录用户能调用（Supabase 默认会校验登录令牌）。
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const NAMES: Record<string, string> = { zh: 'Simplified Chinese', en: 'English', ko: 'Korean' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
  try {
    const key = Deno.env.get('ANTHROPIC_API_KEY')
    if (!key) return json({ error: 'not configured' }, 501)
    const { from, items } = await req.json()
    if (!NAMES[from] || !Array.isArray(items) || items.length === 0 || items.length > 200) return json({ error: 'bad request' }, 400)
    const list = items.map((x: { to: string; text: string }, i: number) => ({ i, to: NAMES[x.to], text: String(x.text).slice(0, 2000) }))
    if (list.some((x) => !x.to)) return json({ error: 'bad language' }, 400)

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 4096,
        system: `You translate recipe text from ${NAMES[from]}. Keep numbers, units and brand names. Ingredient names should be the everyday word a home cook would use. Reply with only a JSON array of strings, one per input item, in the same order.`,
        messages: [{ role: 'user', content: JSON.stringify(list) }],
      }),
    })
    if (!res.ok) return json({ error: 'upstream ' + res.status }, 502)
    const data = await res.json()
    const text = data.content?.[0]?.text ?? '[]'
    const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1))
    return json({ items: list.map((_: unknown, i: number) => (typeof arr[i] === 'string' ? arr[i] : '')) })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})
