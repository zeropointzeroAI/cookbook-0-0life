// 给 AI（Claude / ChatGPT / Gemini / 豆包）的提示词：用户复制过去，AI 写好后再粘贴回网站

export const AI_SITES = [
  { name: 'Claude', url: 'https://claude.ai/new' },
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Gemini', url: 'https://gemini.google.com/app' },
  { name: '豆包', url: 'https://www.doubao.com/chat/' },
]

export const RECIPE_RULES = `规则（必须照做）：
- 三种语言都要填：zh（简体中文）、en（英文）、ko（韩文）。
- 英文标题每个单词首字母大写（Title Case）。
- 糖、糖浆、蜂蜜、枫糖浆一律换成阿洛酮糖 / 阿洛酮糖浆（en: allulose / allulose syrup，ko: 알룰로스 / 알룰로스 시럽），并注明代替了什么。
- 酱油写「酿造酱油」（en: brewed soy sauce，ko: 양조간장）。
- 用量尽量用 g / ml。
- 步骤里提到食材时，把用量写在食材前面，例如「把 20 g 干海带放进 500 ml 清水里」。
- 食材名只写食材本身，做法和备注放在括号里，例如「洋葱（切丁）」。
- categories 从这些里选：chinese, korean, mexican, western, italian, snack, kid-diy。
- tags 只填一个用餐场景：breakfast / main / snack / drink（饮食标签网站会自动识别，不用填）。
- 只输出一段 JSON，不要任何解释。`

export const RECIPE_FORMAT = `{
  "title":   {"zh": "", "en": "", "ko": ""},
  "summary": {"zh": "", "en": "", "ko": ""},
  "minutes": 20, "difficulty": "easy", "servings": 2,
  "cuisine": "korean", "categories": ["korean"], "tags": ["main"],
  "ingredients": [
    {"amount": "300", "unit": "g", "name": {"zh": "", "en": "", "ko": ""}}
  ],
  "steps": [
    {"text": {"zh": "", "en": "", "ko": ""}}
  ]
}`

// 「待整理」里补全一道菜谱：带上现有内容，告诉 AI 缺什么
export function recipeFixPrompt(item, missing) {
  const r = item.recipe || {}
  const current = { title: item.title, summary: item.summary, ingredients: r.ingredients ?? [], steps: r.steps ?? [] }
  return `请把下面这道 0.0_Cook 菜谱补全，然后按「格式」输出完整的 JSON。
需要补的：${missing.join('；')}。
已有的内容请保留原意，只补缺的语言、整理格式。

${RECIPE_RULES}

格式：
${RECIPE_FORMAT}

现有内容：
${JSON.stringify(current, null, 1)}`
}

// 批量导入食材：给一串食材名（或一个主题），AI 返回每个食材的三语名、别名、类别、过敏原、简介
export function ingredientPrompt(names, theme, categories) {
  const what = names.trim()
    ? `食材清单：${names.trim()}`
    : `主题：${theme}。请列出这个主题下最常用的 20 种食材。`
  return `你在帮一个 0 糖、0 添加的健康菜谱网站（0.0_Cook）整理食材库。
${what}

请为每个食材输出一个 JSON 对象，放在一个数组里，只输出 JSON，不要任何解释：
[
  {
    "name_key": "almond milk",            // 小写英文名
    "name": {"zh": "杏仁奶", "en": "Almond Milk", "ko": "아몬드 우유"},
    "aliases": ["unsweetened almond milk", "杏仁乳", "아몬드밀크"],   // 其他常见叫法，三种语言都可以
    "category": "food-dairy",            // 从下面的类别里选一个最合适的
    "allergens": ["nuts"],               // 从 egg, dairy, nuts, peanut, gluten, soy, fish, shellfish, meat, honey, sesame 里选，没有就填 []
    "blurb": {"zh": "一句话简介", "en": "", "ko": ""}
  }
]

规则：
- 英文名每个单词首字母大写；韩文用韩国超市里常见的叫法。
- 不要加糖类食材（白糖、红糖、蜂蜜、枫糖浆）；甜味用阿洛酮糖。
- 简介一句话，说清楚它是什么、怎么吃最好，不要夸张。

可选的类别：
${categories.map((c) => `- ${c.slug}：${c.label}`).join('\n')}`
}

// 从 AI 的回答里取出 JSON（可能带 \`\`\`json 代码块或前后的说明文字）
export function extractJson(text) {
  const s = String(text || '').replace(/```(?:json)?/gi, '')
  const start = s.search(/[[{]/)
  if (start < 0) throw new Error('no json')
  const open = s[start], close = open === '[' ? ']' : '}'
  const end = s.lastIndexOf(close)
  return JSON.parse(s.slice(start, end + 1).replace(/\/\/[^\n"]*$/gm, ''))
}

// 食材 / 分类简介：让 AI 写三语简介，粘贴回来一键填入
export function blurbPrompt(node, path = [], leaf = true, current = {}, tips = {}) {
  const n = node.name || {}
  const where = path.map((p) => p.name?.zh || p.name?.en).filter(Boolean).join(' › ')
  const has = ['zh', 'en', 'ko'].some((l) => current[l]?.trim())
  return `你是 0.0_Cook 网站（无糖、零添加的健康家常菜谱网站）的编辑。请为下面这个${leaf ? '食材' : '食材分类'}写一段简介。

名称：${n.zh || ''} / ${n.en || ''} / ${n.ko || ''}
所在分类：${where || '食材库'}
${has ? `现有简介（可以在此基础上改写、补充）：\n${JSON.stringify(current, null, 2)}\n` : ''}${tips.use || tips.choose || tips.store ? `现有「怎么用 / 怎么挑 / 怎么保存」：\n${JSON.stringify(tips, null, 2)}\n` : ''}
要求：
- 三种语言都要写：zh（简体中文）、en（英文）、ko（韩文），意思一致，自然口语，不要直译腔。
- ${leaf ? '简介写 1–2 句：它是什么、营养亮点。\n- 另外单独写三块，每条一行，每条开头用 **加粗小标题**：\n  「怎么用」（use）：按做法推荐用法或部位，格式如「**清炖 / 煲汤**：推荐……，因为……」，2–8 条；\n  「怎么挑」（choose）：怎么判断新鲜、好坏，2–5 条；\n  「怎么保存」（store）：冷藏、冷冻、解冻等，2–5 条。\n  不适用的可以留空字符串。英文的加粗小标题用 Title Case（每个单词首字母大写）。' : '写 1 句话，概括这一类食材怎么吃更健康。'}
- 每段之间用 \\n 换行；需要强调的词用 **加粗**（每段最多一处）。
- 不推荐任何含糖或含添加剂的吃法；需要甜味时写阿洛酮糖（en: allulose，ko: 알룰로스）；酱油写酿造酱油（en: brewed soy sauce，ko: 양조간장）。
- 不写夸大的功效（不说“治疗”“排毒”等）。
- 只输出一段 JSON，不要任何解释：
${leaf ? '{"zh": "", "en": "", "ko": "", "use": {"zh": "", "en": "", "ko": ""}, "choose": {"zh": "", "en": "", "ko": ""}, "store": {"zh": "", "en": "", "ko": ""}}' : '{"zh": "", "en": "", "ko": ""}'}`
}
