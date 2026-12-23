// 构建后生成分享页：dist/s/<菜谱id>/index.html
// 里面有 og:title / og:description / og:image（微信、KakaoTalk、Facebook 等抓取预览卡片用），打开后马上跳到菜谱页。
// 还没生成的新菜谱：dist/404.html 会把 /s/<id>/ 转到 #/recipes/<id>（只是没有预览卡片，下次部署后就有了）。
import { mkdir, writeFile, readFile } from 'node:fs/promises'

const cfg = await readFile(new URL('../src/config.js', import.meta.url), 'utf8')
const URL_ = cfg.match(/SUPABASE_URL = '([^']+)'/)[1]
const KEY = cfg.match(/SUPABASE_ANON_KEY = '([^']+)'/)[1]
const SITE = 'https://zeropointzeroai.github.io/cookbook-0-0life'
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const pick = (o) => o?.zh || o?.en || o?.ko || ''

const page = ({ title, desc, image, to }) => `<!doctype html><html lang="zh"><head><meta charset="utf-8">
<title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:type" content="article"><meta property="og:site_name" content="0.0_Cook">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:image" content="${esc(image)}">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}"><meta name="description" content="${esc(desc)}">
<meta http-equiv="refresh" content="0;url=${esc(to)}"><link rel="canonical" href="${esc(to)}">
</head><body><script>location.replace(${JSON.stringify(to)})</script><a href="${esc(to)}">${esc(title)}</a></body></html>`

// 404：/s/<id>/ → 菜谱页；其他找不到的网址 → 首页
await writeFile('dist/404.html', `<!doctype html><meta charset="utf-8"><title>0.0_Cook</title><script>
var m = location.pathname.match(/\\/s\\/([0-9a-f-]{36})/i);
location.replace('${SITE}/' + (m ? '#/recipes/' + m[1] : ''));
</script>`)

try {
  const res = await fetch(`${URL_}/rest/v1/items?type=eq.recipe&status=eq.published&select=id,title,summary,cover_url&limit=2000`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const rows = await res.json()
  for (const r of rows) {
    const title = [r.title?.zh, r.title?.en].filter(Boolean).join(' | ') || pick(r.title)
    const image = r.cover_url && /^https?:/.test(r.cover_url) ? r.cover_url : r.cover_url ? `${SITE}/${r.cover_url.replace(/^\//, '')}` : ''
    await mkdir(`dist/s/${r.id}`, { recursive: true })
    await writeFile(`dist/s/${r.id}/index.html`, page({ title: `${title} · 0.0_Cook`, desc: pick(r.summary) || '0 糖 · 0 添加 · 0 难度', image, to: `${SITE}/#/recipes/${r.id}` }))
  }
  console.log(`share pages: ${rows.length}`)
} catch (e) {
  console.warn('share pages skipped:', e.message) // 读不到数据库也不影响网站发布
}
