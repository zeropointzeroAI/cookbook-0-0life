// 宽松地从 AI 回复里取出 JSON：
// 去掉 ```json 代码块、前后说明文字、// 和 /* */ 注释、多余的逗号；字符串里直接换行的也能读；
// 中文弯引号当成 JSON 引号用的情况也会尝试修正
export function looseJson(text) {
  const s = String(text || '').replace(/\u00a0/g, ' ').replace(/```[a-z]*\s*/gi, '').replace(/```/g, '')
  const start = s.search(/[[{]/)
  if (start < 0) throw new Error('no json')
  const body = cut(s, start)
  const tries = [body, body.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")]
  let last
  for (const t of tries) {
    try { return JSON.parse(clean(t)) } catch (e) { last = e }
  }
  throw last
}

// 从 start 开始找到配对的右括号（跳过字符串里的括号）
function cut(s, start) {
  let depth = 0, inStr = false, esc = false
  for (let i = start; i < s.length; i++) {
    const c = s[i]
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue }
    if (c === '"') inStr = true
    else if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') { depth--; if (depth === 0) return s.slice(start, i + 1) }
  }
  return s.slice(start) // 没找到配对：AI 回复被截断了，交给 JSON.parse 报错
}

// 去注释、去多余逗号、把字符串里的真换行改成 \n
function clean(s) {
  let out = '', inStr = false, esc = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inStr) {
      if (esc) { out += c; esc = false; continue }
      if (c === '\\') { out += c; esc = true; continue }
      if (c === '"') { inStr = false; out += c; continue }
      if (c === '\n') { out += '\\n'; continue }
      if (c === '\r') continue
      if (c === '\t') { out += '\\t'; continue }
      out += c; continue
    }
    if (c === '"') { inStr = true; out += c; continue }
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; out += '\n'; continue }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i + 2); if (i < 0) break; i++; continue }
    out += c
  }
  return out.replace(/,\s*([}\]])/g, '$1')
}
