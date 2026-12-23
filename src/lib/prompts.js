import { looseJson } from './looseJson.js'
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
- 有几种食材都可以用时，用「 / 」（前后各一个空格）隔开，中文、英文、韩文都一样，不要写「或」「or」「또는」。例如 zh「切达芝士 / 马苏里拉芝士」、en「cheddar / mozzarella」、ko「체다 치즈 / 모차렐라 치즈」；三种语言的顺序要一致。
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
// 食材页的写法规则（简介 + 怎么用 / 怎么挑 / 怎么保存），两个提示词共用
export const TIP_STYLE = `写法规则（照「牛肉」这一页的格式写）：
- blurb（简介）：只写 1–2 句，说它是什么、营养亮点。不要在简介里列做法。
- tips.use（怎么用）：按做法推荐用法或部位，3–8 条。
- tips.choose（怎么挑）：怎么判断新鲜、好坏、等级，2–5 条。
- tips.store（怎么保存）：冷藏、冷冻、解冻、开封后，2–5 条。
- 每条单独一行（用 \\n 分行），每条开头是加粗的小标题：
  中文：**清炖 / 煲汤：**推荐牛腩、牛腱子……（冒号用全角「：」，放在加粗里面）
  英文：**Clear Soup / Simmering:** Brisket, Shank……（小标题每个单词首字母大写）
  韩文：**맑은 탕 / 국거리:** 양지, 사태……
- 小标题后面先给推荐，再用一句话说原因。
- 三种语言意思一致，自然口语，不要直译腔。
- 不适用的块（比如盐不用挑）就留空字符串，网站会自动不显示。
- 不推荐任何含糖或含添加剂的吃法；需要甜味写阿洛酮糖（en: allulose，ko: 알룰로스）；酱油写酿造酱油（en: brewed soy sauce，ko: 양조간장）。
- 不写夸大的功效（不说“治疗”“排毒”等）。

示例（牛肉，节选）：
{"zh": "优质蛋白、铁和锌的好来源。不同部位肉质差别很大，选对部位，做法就成功了一半。",
 "en": "A great source of quality protein, iron and zinc. Different cuts vary hugely, so picking the right cut is half the recipe.",
 "ko": "양질의 단백질과 철분, 아연이 풍부해요. 부위마다 육질이 크게 달라서, 부위만 잘 골라도 요리의 절반은 성공이에요.",
 "use": {"zh": "**清炖 / 煲汤：**推荐牛腩、牛腱子、牛尾。富含胶质，越炖越软糯，汤头浓郁。\\n**快炒 / 滑炒：**推荐牛里脊、牛上脑。纤维细腻几乎无筋，大火快炒不易老。",
         "en": "**Clear Soup / Simmering:** Brisket, Shank, Oxtail. Rich in collagen, they turn tender and make a deep broth.\\n**Stir-Frying:** Tenderloin, Chuck Eye Roll. Fine-grained and nearly tendon-free, they stay tender over high heat.",
         "ko": "**맑은 탕 / 국거리:** 양지, 사태, 소꼬리. 콜라겐이 풍부해 오래 끓일수록 부드럽고 국물이 진해요.\\n**볶음 요리:** 안심, 목심. 결이 곱고 힘줄이 거의 없어 센 불에 볶아도 질기지 않아요."},
 "choose": {"zh": "**颜色：**鲜红或樱桃红、有光泽；发暗发褐、有黏液的不要。", "en": "**Colour:** Bright to cherry red with a sheen; skip dull brown or slimy meat.", "ko": "**색:** 선홍색이나 체리빛으로 윤기가 있어야 해요. 거무스름하거나 끈적이면 피하세요."},
 "store": {"zh": "**冷冻：**按一次的用量分装，挤出空气密封，写上日期；−18℃ 可存 3–6 个月。", "en": "**Freezer:** Portion into single-meal bags, press out the air, seal and date; keeps 3–6 months at −18°C.", "ko": "**냉동:** 한 번 먹을 양씩 나눠 공기를 빼고 밀봉해 날짜를 적어 두세요. −18℃에서 3–6개월 보관할 수 있어요."}}`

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
    "blurb": {"zh": "", "en": "", "ko": ""},
    "tips": {"use": {"zh": "", "en": "", "ko": ""}, "choose": {"zh": "", "en": "", "ko": ""}, "store": {"zh": "", "en": "", "ko": ""}}
  }
]

规则：
- 英文名每个单词首字母大写；韩文用韩国超市里常见的叫法。
- 不要加糖类食材（白糖、红糖、蜂蜜、枫糖浆）；甜味用阿洛酮糖。
- 注意：输出里不能有 // 注释。

${TIP_STYLE}

可选的类别：
${categories.map((c) => `- ${c.slug}：${c.label}`).join('\n')}`
}

// 从 AI 的回答里取出 JSON（可能带 \`\`\`json 代码块或前后的说明文字）
export function extractJson(text) {
  return looseJson(text)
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
${leaf ? TIP_STYLE : `- 三种语言都要写：zh（简体中文）、en（英文）、ko（韩文），意思一致，自然口语。
- 写 1 句话，概括这一类食材怎么吃更健康，不写夸大的功效。`}
- 只输出一段 JSON，不要任何解释：
${leaf ? '{"zh": "", "en": "", "ko": "", "use": {"zh": "", "en": "", "ko": ""}, "choose": {"zh": "", "en": "", "ko": ""}, "store": {"zh": "", "en": "", "ko": ""}}' : '{"zh": "", "en": "", "ko": ""}'}`
}

// 新建产品：AI 补全三语名称、品牌、简介、规格
export function productPrompt({ name, url, ingredient }) {
  return `你是 0.0_Cook 网站（无糖、零添加的健康家常菜谱网站）的编辑，正在把一个产品加入「${ingredient || '食材'}」的商品排行。

${url ? `购买链接：${url}\n请打开链接读取商品页；打不开的话，就根据下面的名称判断，不知道的字段留空。` : ''}
${name ? `产品名称：${name}` : ''}

请补全这个产品的信息：
- title：三种语言的产品名。zh 简体中文，en 英文（每个单词首字母大写），ko 用商品页上的韩文名。保留品牌和规格。
- brand：品牌名（一个写法即可，不要括号里再写一遍）。
- package：包装规格，例如 "300g"、"1kg"、"500ml"、"10入"。
- price：商品页上的售价，只写数字（韩元），看不到就填 null。
- image：商品页主图的图片网址（一般是 thumbnail*.coupangcdn.com 开头的大图），不要用 affiliate/banner 卡片图；找不到就留空。
- summary：三语简介，各 1–2 句：它是什么、配料是否干净（无糖无添加）、适合做什么菜。
  不要写评价数量、销量、价格、每 100g 单价这类会变化的数字；不夸大，不编造。
  如果配料含糖或添加剂，在简介里如实说明。

只输出一段 JSON，不要任何解释：
{"title": {"zh": "", "en": "", "ko": ""}, "brand": "", "package": "", "price": null, "image": "", "summary": {"zh": "", "en": "", "ko": ""}}`
}

// 添加菜谱：用户写想做的菜名，或贴一个菜谱网址 / 视频网址 → 生成给 AI 的提示词
export function recipeCreatePrompt(input, page = null) {
  const s = String(input || '').trim()
  const isUrl = /^https?:\/\//i.test(s)
  const isVideo = /youtube\.com|youtu\.be|bilibili\.com|vimeo\.com/i.test(s)
  const task = !s
    ? '请推荐一道适合在家做的 0 糖、0 添加的家常菜，并写成完整菜谱。'
    : isUrl && page
      ? `下面是网站已经帮你从这个网页读取到的菜谱内容（${s}）。不需要再打开网址，请直接根据这些内容整理成完整菜谱，缺的语言翻译补齐：\n${JSON.stringify(page, null, 1)}`
    : isUrl
      ? `请打开这个${isVideo ? '视频' : '网页'}，把里面的菜谱整理成完整菜谱：\n${s}\n如果打不开，请告诉我，不要编造。${isVideo ? '\n这是视频：请在 "video" 里填这个网址，并给每个步骤填 "start" / "end"（这一步在视频里的开始、结束秒数，整数）；看不出来就填 null。' : ''}`
      : `我想做：「${s}」。请写一道这道菜的完整家常菜谱。`
  return `你在帮 0.0_Cook（0 糖、0 添加、0 难度的健康菜谱网站）整理菜谱。
${task}

${RECIPE_RULES}
- 步骤写清楚火候和时间，每一步一件事，5–10 步为宜。
- summary 用 1–2 句话说这道菜的特点。

格式：
{
  "title":   {"zh": "", "en": "", "ko": ""},
  "summary": {"zh": "", "en": "", "ko": ""},
  "minutes": 20, "difficulty": "easy", "servings": 2,
  "cuisine": "korean", "categories": ["korean"], "tags": ["main"],
  "video": "",
  "ingredients": [
    {"amount": "300", "unit": "g", "name": {"zh": "", "en": "", "ko": ""}}
  ],
  "steps": [
    {"text": {"zh": "", "en": "", "ko": ""}, "start": null, "end": null}
  ]
}`
}

// 菜谱封面图：给会画图的 AI（ChatGPT / Gemini / 豆包）生成 16:9 极简背景的菜品照片
export const IMAGE_AI_SITES = AI_SITES.filter((a) => a.name !== 'Claude')
export function coverImagePrompt({ dish, ingredients = [] }) {
  const ing = ingredients.filter(Boolean).slice(0, 8).join('、')
  return `请直接生成一张图片（不要只给文字描述）：

菜品：${dish || '（菜名）'}
${ing ? `主要食材：${ing}\n` : ''}
画面要求：
- 横版 16:9。
- 真实的美食摄影照片风格，不要插画、不要卡通、不要 3D 渲染。
- 极简背景：纯色或几乎纯色的暖米白色背景（接近 #FAF7F1），干净无杂物，可以有很淡的自然阴影。
- 菜品装在简单的白色或浅色餐具里，放在画面中间偏下，周围留大量空白。
- 柔和的自然侧光，颜色真实、诱人，不要过度饱和。
- 45° 俯拍或正上方俯拍。
- 画面里不要出现任何文字、logo、水印、手或人。
- 菜的样子要符合这道菜真实的做法，不要加菜谱里没有的配料。`
}

// 过敏检查结果：用户把检查单图片 + 这段提示词发给自己的 AI，再把回复粘贴回设置页
export function allergyScanPrompt(lang = 'zh') {
  const ask = { zh: '请看我附上的过敏检查结果图片（可能是韩文、中文或英文的检查单，比如 MAST / IgE 检测）。', en: 'Please read the allergy test result image I attached (it may be in Korean, Chinese or English, e.g. a MAST / IgE panel).', ko: '첨부한 알레르기 검사 결과 이미지를 읽어 주세요 (MAST / IgE 검사지 등, 한국어·중국어·영어일 수 있어요).' }[lang] || ''
  return `${ask}

Find every FOOD item that is positive / elevated (class 1 or higher, or marked high / 양성 / 阳性). Ignore non-food items (dust mites, pollen, pets, mould, latex, drugs).
Map each one to these codes only:
egg (egg white, egg yolk, 달걀흰자, 난황), dairy (milk, cheese, casein, 우유), nuts (almond, walnut, cashew, hazelnut, pistachio, 호두, 아몬드), peanut, gluten (wheat, barley, rye, 밀, 보리), soy (soybean, 대두), fish (cod, salmon, tuna, mackerel, 고등어), shellfish (shrimp, crab, lobster, clam, oyster, mussel, 새우, 게, 조개), sesame, honey, meat (beef, pork, chicken, 소고기, 돼지고기, 닭고기).

Reply with JSON only, nothing else:
{
  "allergens": ["egg", "dairy"],
  "found": [{"item": "달걀흰자 Egg white", "class": "3", "code": "egg"}],
  "unsure": ["items you could not read clearly or could not map"]
}`
}
