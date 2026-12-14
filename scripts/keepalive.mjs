// 读一次 site_settings 里的 heartbeat，让 Supabase 记录到活动
import { SUPABASE_URL, SUPABASE_ANON_KEY, isConfigured } from '../src/config.js'

if (!isConfigured) {
  console.log('Supabase 还没配置（src/config.js 为空），跳过。')
  process.exit(0)
}

const res = await fetch(`${SUPABASE_URL}/rest/v1/site_settings?key=eq.heartbeat&select=key`, {
  headers: { apikey: SUPABASE_ANON_KEY },
})
console.log('heartbeat', res.status, await res.text())
if (!res.ok) process.exit(1)
