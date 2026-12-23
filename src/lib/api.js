import { supabase } from './supabase.js'

// 列表卡片需要的字段
const BASE = `id, type, status, title, summary, cover_url, featured, byline, published_at, created_at,
  author:profiles!items_author_id_fkey(id, display_name, avatar_url),
  item_categories(category:categories(id, type, slug, name)),
  item_tags(tag:tags(id, slug, kind, name, position))`
const CARD = `${BASE},
  recipe_details(minutes, difficulty, servings, cuisine),
  product_details(price, currency, brand, rating, platform, affiliate_url, specs)`

const one = (x) => (Array.isArray(x) ? x[0] : x) ?? null

export function normalize(row) {
  if (!row) return row
  return {
    ...row,
    recipe: one(row.recipe_details),
    product: one(row.product_details),
    categories: (row.item_categories ?? []).map((c) => c.category).filter(Boolean),
    tags: (row.item_tags ?? []).map((x) => x.tag).filter(Boolean).sort((a, b) => a.position - b.position),
  }
}

async function run(q) {
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function listItems({ type, featured, category, limit = 60, drafts = false } = {}) {
  if (!supabase) return []
  let q = supabase.from('items').select(CARD)
  if (!drafts) q = q.eq('status', 'published')
  q = q.order('featured', { ascending: false }).order('published_at', { ascending: false, nullsFirst: true }).order('created_at', { ascending: false }).limit(limit)
  if (type) q = q.eq('type', type)
  if (featured) q = q.eq('featured', true)
  let rows = (await run(q)).map(normalize)
  // 公开列表只显示标题三种语言都齐的（缺语言的先隐藏，进管理页「待整理」）；管理员（drafts）看全部
  if (!drafts) rows = rows.filter(titleComplete)
  return category ? rows.filter((r) => r.categories.some((c) => c.slug === category)) : rows
}

const LANG3 = ['zh', 'en', 'ko']
const full = (o) => LANG3.every((l) => String(o?.[l] ?? '').trim())
export const titleComplete = (item) => full(item.title)
export const missingLangs = (o) => LANG3.filter((l) => !String(o?.[l] ?? '').trim())

// 管理页「待整理」：所有菜谱 / 产品（含草稿）+ 菜谱的食材和步骤
export async function listForReview() {
  const rows = await run(supabase.from('items').select('id, type, status, title, summary, cover_url, author, created_at, recipe_details(ingredients, steps)').order('created_at', { ascending: false }).limit(1000))
  return rows.map((r) => ({ ...r, recipe: Array.isArray(r.recipe_details) ? r.recipe_details[0] : r.recipe_details }))
}
export async function listAllNodes() {
  return run(supabase.from('ranking_nodes').select('id, parent_id, domain, slug, name, icon, image_url, ingredient_id').order('position'))
}
export async function listAllIngredients() {
  const r0 = await supabase.from('ingredients').select('id, name_key, name, aliases, allergens, image_url, merged_into, review, created_at')
  if (!r0.error) return r0.data
  const r = await supabase.from('ingredients').select('id, name_key, name, aliases, allergens, image_url, merged_into')
  if (!r.error) return r.data
  return run(supabase.from('ingredients').select('id, name_key, name, image_url, merged_into'))
}
export async function deleteIngredient(id) {
  const { error } = await supabase.from('ingredients').delete().eq('id', id)
  if (error) throw error
}
// 批量导入食材：按 name_key 新增或更新；可选挂到分类树下面（同时建一个分类节点）
export async function upsertIngredients(list) {
  const out = []
  for (const x of list) {
    const row = { name_key: x.name_key, name: x.name, aliases: x.aliases ?? [], allergens: x.allergens ?? [] }
    if (x.description) row.description = x.description
    const ing = await run(supabase.from('ingredients').upsert(row, { onConflict: 'name_key' }).select('id').single())
    if (x.parent) {
      const slug = `${x.parent.slug}-${x.name_key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
      const exists = await run(supabase.from('ranking_nodes').select('id').eq('slug', slug).maybeSingle())
      if (!exists) await run(supabase.from('ranking_nodes').insert({ parent_id: x.parent.id, domain: x.parent.domain, slug, name: x.name, ingredient_id: ing.id, position: 999, blurb: x.blurb ?? {}, ...(x.tips ? { tips: x.tips } : {}) }))
      else await run(supabase.from('ranking_nodes').update({ ingredient_id: ing.id }).eq('id', exists.id))
    }
    out.push(ing.id)
  }
  return out
}

export async function getItem(id) {
  const row = await run(supabase.from('items').select(`${BASE}, recipe_details(*), product_details(*)`).eq('id', id).maybeSingle())
  return normalize(row)
}

export async function getLinkedProducts(itemId) {
  const rows = await run(supabase.from('item_links').select(`role, note, position, product:items!item_links_to_item_fkey(${CARD})`).eq('from_item', itemId).order('position'))
  return rows.filter((r) => r.product).map((r) => ({ ...r, product: normalize(r.product) }))
}

export async function getRecipesUsing(productId) {
  const rows = await run(supabase.from('item_links').select(`recipe:items!item_links_from_item_fkey(${CARD})`).eq('to_item', productId))
  return rows.map((r) => normalize(r.recipe)).filter(Boolean)
}

// 产品页「相关菜谱」：① 菜谱里直接链接了这个产品 ② 用到这个产品所属食材（名字或别名）的菜谱
export async function getRelatedRecipes(productId) {
  const [direct, links] = await Promise.all([
    getRecipesUsing(productId).catch(() => []),
    run(supabase.from('ingredient_products').select('ingredient:ingredients(name, aliases)').eq('product_id', productId)).catch(() => []),
  ])
  const names = [...new Set(links.flatMap((l) => [...Object.values(l.ingredient?.name || {}), ...(l.ingredient?.aliases || [])]).filter(Boolean))]
  const byName = names.length ? await getRecipesUsingNames(names).catch(() => []) : []
  const seen = new Set(); const out = []
  for (const r of [...direct, ...byName]) if (r && !seen.has(r.id)) { seen.add(r.id); out.push(r) }
  return out
}

export async function getIngredientLinks(lines) {
  if (!lines?.length) return new Map()
  const rows = await run(supabase.rpc('ingredient_links', { _lines: lines }))
  return new Map(rows.map((r) => [r.idx - 1, r.id]))
}

export async function getIngredient(id) {
  const [ingredient, ranking] = await Promise.all([
    run(supabase.from('ingredients').select('*, group:ingredient_groups(name)').eq('id', id).maybeSingle()),
    run(supabase.from('ingredient_products').select(`position, package_grams, sales_count, product:items(${CARD})`).eq('ingredient_id', id)),
  ])
  return { ingredient, ranking: ranking.filter((r) => r.product).map((r) => ({ ...r, product: normalize(r.product) })) }
}

export async function listCategories(type) {
  return run(supabase.from('categories').select('*').eq('type', type).order('sort_order'))
}

export async function getSetting(key) {
  const row = await run(supabase.from('site_settings').select('value').eq('key', key).maybeSingle())
  return row?.value ?? null
}

export async function listHeroSlides({ all = false } = {}) {
  let q = supabase.from('hero_slides').select('*').order('sort_order')
  if (!all) q = q.eq('is_active', true)
  return run(q)
}

// 收藏与评分
export async function getMyBookmark(itemId, userId) {
  if (!userId) return false
  const row = await run(supabase.from('bookmarks').select('item_id').eq('item_id', itemId).eq('user_id', userId).maybeSingle())
  return Boolean(row)
}
export const setBookmark = (itemId, on) =>
  on ? run(supabase.from('bookmarks').insert({ item_id: itemId })) : run(supabase.from('bookmarks').delete().eq('item_id', itemId))

export async function getRatings(itemId, userId) {
  const rows = await run(supabase.from('ratings').select('user_id, stars').eq('item_id', itemId))
  const avg = rows.length ? rows.reduce((s, r) => s + r.stars, 0) / rows.length : 0
  return { avg, count: rows.length, mine: rows.find((r) => r.user_id === userId)?.stars ?? 0 }
}
export const rate = (itemId, stars) => run(supabase.from('ratings').upsert({ item_id: itemId, stars }, { onConflict: 'user_id,item_id' }))

// 图片上传到 media/<用户id>/...
// 上传前压缩：最长边 1200px，转成 webp（截图常常几 MB，压完一般只有几十 KB）
export async function shrinkImage(file, max = 1200) {
  if (!/^image\/(png|jpe?g|webp|bmp)$/i.test(file.type || '')) return file
  try {
    const bmp = await createImageBitmap(file)
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.85))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], (file.name || 'image').replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' })
  } catch { return file }
}

// 从粘贴事件里取图片（截图后 Ctrl+V）
export const imageFromClipboard = (e) => [...(e.clipboardData?.items || [])].find((x) => x.type.startsWith('image/'))?.getAsFile() || null

// opts.crop：上传前先弹出裁切框（宽高比，例如 4/3、1）；opts.round：圆形预览。取消裁切就返回 null，什么都不传
export async function uploadImage(file, userId, folder = 'uploads', opts = {}) {
  if (opts.crop) {
    const { cropImage } = await import('./crop.jsx')
    file = await cropImage(file, opts.crop, { round: opts.round })
    if (!file) return null
  }
  file = await shrinkImage(file)
  const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase()
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl
}

// 相对路径的图片（如 img/xx.jpg）补上站点前缀
export const imgUrl = (u) => (!u ? null : /^(https?:|data:|blob:)/.test(u) ? u : `${import.meta.env.BASE_URL}${u.replace(/^\//, '')}`)

// 排行榜（人工排序）：榜单 + 大品类 + 按名次排好的产品
export async function listRankings({ all = false } = {}) {
  let q = supabase.from('rankings')
    .select(`*, category:categories(id, slug, name, sort_order), ranking_items(rank, note, product:items(${CARD}))`)
    .order('position')
  if (!all) q = q.eq('is_hidden', false)
  const rows = await run(q)
  // 主题榜里的食材分类（0010 还没运行时为空）
  const { data: topics } = await supabase.from('ranking_topics')
    .select('ranking_id, rank, note, node:ranking_nodes(id, slug, name, icon, image_url, blurb)').order('rank')
  for (const r of rows) r.topics = (topics ?? []).filter((x) => x.ranking_id === r.id && x.node)
  return rows.map((r) => ({
    ...r,
    items: (r.ranking_items ?? []).filter((x) => x.product && (all || x.product.status !== 'draft'))
      .sort((a, b) => a.rank - b.rank).map((x) => ({ ...x, product: normalize(x.product) })),
  }))
}

// 多个食材的商品排行（按手工名次），用于食材清单的购买按钮和小窗
export async function getIngredientRankings(ids) {
  const map = new Map()
  if (!supabase || !ids.length) return map
  const rows = await run(supabase.from('ingredient_products').select(`ingredient_id, position, package_grams, sales_count, product:items(${CARD})`).in('ingredient_id', ids))
  for (const r of rows) {
    if (!r.product || r.product.status === 'draft') continue
    if (!map.has(r.ingredient_id)) map.set(r.ingredient_id, [])
    map.get(r.ingredient_id).push({ ...r, product: normalize(r.product) })
  }
  for (const list of map.values()) list.sort((a, b) => a.position - b.position)
  return map
}

// ---------- 排行榜分类树（ranking_nodes） ----------
// 一个分类节点 + 它上面的路径 + 下一层
export async function getRankNode(slug) {
  const node = await run(supabase.from('ranking_nodes').select('*').eq('slug', slug).maybeSingle())
  if (!node) return null
  const path = []
  for (let p = node.parent_id; p;) {
    const n = await run(supabase.from('ranking_nodes').select('id, parent_id, slug, name, domain').eq('id', p).maybeSingle())
    if (!n) break
    path.unshift(n); p = n.parent_id
  }
  const children = await run(supabase.from('ranking_nodes').select('id, slug, name, icon, image_url, ingredient_id').eq('parent_id', node.id).order('position'))
  // 再往下一层（子类别页：按颜色 / 小类分组显示食材）
  const grand = children.length
    ? await run(supabase.from('ranking_nodes').select('id, parent_id, slug, name, icon, image_url, ingredient_id').in('parent_id', children.map((c) => c.id)).order('position'))
    : []
  // 这个节点（和它下面的食材）出现在哪些主题榜单里
  const ids = [node.id, ...children.map((c) => c.id), ...grand.map((g) => g.id)]
  let rankings = []
  try {
    const rows = await run(supabase.from('ranking_topics').select('rank, node_id, ranking:rankings(id, title, is_hidden)').in('node_id', ids))
    const seen = new Map()
    for (const r of rows) if (r.ranking && !r.ranking.is_hidden && !seen.has(r.ranking.id)) seen.set(r.ranking.id, { ...r.ranking, rank: r.node_id === node.id ? r.rank : null })
    rankings = [...seen.values()]
  } catch { rankings = [] }
  return { node, path, children, grand, rankings }
}

// 用到这些名字（英 / 中 / 韩）的已发布菜谱
export async function getRecipesUsingNames(names) {
  const list = names.filter((n) => n && n.length >= 2)
  if (!list.length) return []
  const rows = await run(supabase.rpc('recipes_using_names', { _names: list }))
  const ids = rows.map((r) => (typeof r === 'string' ? r : r.recipes_using_names)).filter(Boolean)
  if (!ids.length) return []
  return (await run(supabase.from('items').select(CARD).in('id', ids).eq('status', 'published'))).map(normalize)
}

// 管理员：改状态 / 精选 / 删除
export async function updateItem(id, patch) {
  const { error } = await supabase.from('items').update(patch).eq('id', id)
  if (error) throw error
}
export async function deleteItem(id) {
  const { error } = await supabase.from('items').delete().eq('id', id)
  if (error) throw error
}

// —— 标签 ——
export async function listTags() {
  return run(supabase.from('tags').select('id, slug, kind, name, position').order('position'))
}
export async function setItemTags(itemId, tagIds) {
  const { error: e1 } = await supabase.from('item_tags').delete().eq('item_id', itemId)
  if (e1) throw e1
  if (tagIds.length) {
    const { error: e2 } = await supabase.from('item_tags').insert(tagIds.map((tag_id) => ({ item_id: itemId, tag_id })))
    if (e2) throw e2
  }
}

// —— 评论（点赞多的在前，同样多时新的在前）——
export async function listComments(itemId) {
  const rows = await run(supabase.from('comments')
    .select('id, body, images, created_at, user:profiles!comments_user_id_fkey(id, display_name, avatar_url), comment_likes(user_id)')
    .eq('item_id', itemId).order('created_at', { ascending: false }).limit(300))
  return rows.map((c) => ({ ...c, likes: c.comment_likes?.length ?? 0, likedBy: new Set((c.comment_likes ?? []).map((l) => l.user_id)) }))
    .sort((a, b) => b.likes - a.likes || new Date(b.created_at) - new Date(a.created_at))
}
export async function addComment(itemId, body, images) {
  const { error } = await supabase.from('comments').insert({ item_id: itemId, body, images })
  if (error) throw error
}
export async function deleteComment(id) {
  const { error } = await supabase.from('comments').delete().eq('id', id)
  if (error) throw error
}
export async function setLike(commentId, on) {
  const { error } = on
    ? await supabase.from('comment_likes').insert({ comment_id: commentId })
    : await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', (await supabase.auth.getUser()).data.user?.id)
  if (error) throw error
}

// ---------- 产品页（排行榜并入） ----------
// 三个大泡泡：食物 / 用品 / 美妆
export async function listDomains() {
  return run(supabase.from('ranking_nodes').select('id, domain, slug, name, icon, soon').is('parent_id', null).order('position'))
}

// 每个产品被收藏了几次（Map: id → 次数）
export async function getBookmarkCounts(ids) {
  const map = new Map()
  if (!supabase || !ids.length) return map
  const { data, error } = await supabase.rpc('bookmark_counts', { _ids: ids })
  if (error) return map   // 还没运行 0009 时，按 0 处理
  for (const r of data ?? []) map.set(r.item_id, r.n)
  return map
}

// 管理员：改分类的照片 / 简介
export async function updateRankNode(id, patch) {
  return run(supabase.from('ranking_nodes').update(patch).eq('id', id))
}

// Wiki：登录用户编辑食材页（照片 / 简介 / 怎么用 / 怎么挑 / 怎么保存），每次都留记录
export async function wikiEditNode(id, { image_url, blurb, tips }) {
  const { error } = await supabase.rpc('wiki_edit_node', { _id: id, _image: image_url || '', _blurb: blurb || {}, _tips: tips || {} })
  if (error) throw error
}
export async function getNodeEditLog(nodeId) {
  const { data, error } = await supabase.rpc('node_edit_log', { _node: nodeId })
  if (error) return [] // 还没跑 0015 时不报错
  return data || []
}
export async function revertNodeEdit(editId) {
  const { error } = await supabase.rpc('wiki_revert_edit', { _edit: editId })
  if (error) throw error
}

// 管理员：保存一个食材的商品排行（顺序 = 名次）
export async function saveIngredientRanking(ingredientId, productIds) {
  const { error: e1 } = await supabase.from('ingredient_products').delete().eq('ingredient_id', ingredientId).not('product_id', 'in', `(${productIds.length ? productIds.join(',') : '00000000-0000-0000-0000-000000000000'})`)
  if (e1) throw e1
  if (!productIds.length) return
  const rows = productIds.map((product_id, position) => ({ ingredient_id: ingredientId, product_id, position }))
  const { error } = await supabase.from('ingredient_products').upsert(rows, { onConflict: 'ingredient_id,product_id' })
  if (error) throw error
}

// 食材 → 排行榜里对应的分类（食材页统一用分类页的排版）
export async function getNodeSlugForIngredient(id) {
  // 合并过的食材：先找到正式的那一个
  const ing = await run(supabase.from('ingredients').select('merged_into').eq('id', id).maybeSingle())
  const target = ing?.merged_into || id
  const rows = await run(supabase.from('ranking_nodes').select('slug').eq('ingredient_id', target).limit(1))
  return rows[0]?.slug ?? null
}

// 菜谱里认不出来的新食材：自动建进食材表（标成「待整理」），管理员在后台检查后加进食材库
const NOT_FOOD = /^(水|清水|温水|冷水|热水|开水|冰水|冰块|冰|凉水|water|warm water|cold water|hot water|boiling water|ice|ice water|ice cubes|물|찬물|따뜻한 물|뜨거운 물|얼음|얼음물)$/i
const cleanName = (v) => String(v || '').replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, ' ').replace(/^[\s,，、:：]+|[\s,，、:：。.]+$/g, '').trim()
export async function addNewIngredients(lines, itemId) {
  const want = []
  for (const l of lines) {
    const name = { zh: cleanName(l.name?.zh), en: cleanName(l.name?.en).toLowerCase(), ko: cleanName(l.name?.ko) }
    if (!name.zh && !name.en && !name.ko) continue
    if ([name.zh, name.en, name.ko].some((x) => x && NOT_FOOD.test(x))) continue
    const key = (name.en || name.zh || name.ko).slice(0, 60)
    if (key.length < 2 && !/[\u3400-\u9fff가-힣]/.test(key)) continue
    want.push({ key, name: { ...name, en: name.en ? name.en.replace(/\b\w/g, (c) => c.toUpperCase()) : '' } })
  }
  if (!want.length) return 0
  const { data, error } = await supabase.rpc('add_recipe_ingredients', { _items: want.slice(0, 40), _item: itemId ?? null })
  if (error) return 0 // 还没运行 0014：不影响保存菜谱
  return data ?? 0
}
export async function setIngredientReviewed(id) {
  const { error } = await supabase.from('ingredients').update({ review: false }).eq('id', id)
  if (error) throw error
}
export async function addIngredientToLibrary(ing, parent) {
  const tail = (ing.name?.en || ing.name_key || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || String(ing.id).slice(0, 8)
  const slug = `${parent.slug}-${tail}`
  const name = { zh: ing.name?.zh || '', en: ing.name?.en || ing.name_key, ko: ing.name?.ko || '' }
  const exists = await run(supabase.from('ranking_nodes').select('id').eq('slug', slug).maybeSingle())
  if (exists) await run(supabase.from('ranking_nodes').update({ ingredient_id: ing.id }).eq('id', exists.id))
  else await run(supabase.from('ranking_nodes').insert({ parent_id: parent.id, domain: parent.domain || 'food', slug, name, ingredient_id: ing.id, position: 900, blurb: {} }))
  await supabase.from('ingredients').update({ review: false }).eq('id', ing.id)
  return slug
}

// 图片框里贴进带 <img src="…"> 的代码时，自动取出图片网址
// 注意：Coupang「블로그용 태그」里的是整张卡片图（带 logo 和按钮），不适合当产品图 → isCoupangBanner 提醒
export function imgFromPaste(v) {
  const s = String(v || '').trim()
  const m = s.match(/<img[^>]+src=["']([^"']+)["']/i)
  return (m ? m[1] : s).replace(/^\/\//, 'https://')
}

export const isCoupangBanner = (u) => /coupangcdn\.com\/image\/affiliate\/banner\//i.test(String(u || ''))
export const BANNER_WARN = '这是 Coupang 整张卡片图（带 logo 和按钮），不适合当产品图。请在 Coupang 商品页的大图上点右键 →「复制图片地址」，再贴到这里。'

// ---------- 个人主页 / 关注 ----------
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export async function getProfile(key) {
  const k = String(key || '').replace(/^@/, '')
  if (!k) return null
  if (UUID.test(k)) return run(supabase.from('profiles').select('*').eq('id', k).maybeSingle())
  const { data, error } = await supabase.from('profiles').select('*').ilike('handle', k).maybeSingle()
  return error ? null : data   // 还没加 handle 栏位时当作找不到
}
export async function getProfileStats(id) {
  const { data, error } = await supabase.rpc('profile_stats', { _id: id })
  if (!error && data?.[0]) return data[0]
  // 还没运行 0013 时，用普通查询算
  const [r, a, b] = await Promise.all([
    supabase.from('items').select('id', { count: 'exact', head: true }).eq('author_id', id).eq('type', 'recipe').eq('status', 'published'),
    supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', id),
    supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', id),
  ])
  return { recipes: r.count ?? 0, followers: a.count ?? 0, following: b.count ?? 0 }
}
export async function listUserRecipes(id, { drafts = false } = {}) {
  let q = supabase.from('items').select(CARD).eq('author_id', id).eq('type', 'recipe').order('created_at', { ascending: false }).limit(200)
  if (!drafts) q = q.eq('status', 'published')
  return (await run(q)).map(normalize)
}
export async function listUserBookmarks(id) {
  const rows = await run(supabase.from('bookmarks').select(`created_at, item:items(${CARD})`).eq('user_id', id).order('created_at', { ascending: false }).limit(200))
  return rows.map((r) => r.item && normalize(r.item)).filter(Boolean)
}
export async function isFollowing(me, them) {
  if (!me || !them || me === them) return false
  const { data } = await supabase.from('follows').select('following_id').eq('follower_id', me).eq('following_id', them).maybeSingle()
  return !!data
}
export async function setFollow(them, on) {
  const { data: u } = await supabase.auth.getUser()
  if (!u?.user) throw new Error('login')
  const r = on
    ? await supabase.from('follows').insert({ following_id: them })
    : await supabase.from('follows').delete().eq('follower_id', u.user.id).eq('following_id', them)
  if (r.error && !/duplicate/i.test(r.error.message)) throw r.error
}
export async function updateMyProfile(id, patch) {
  const { error } = await supabase.from('profiles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

// —— My Cook Plan（0016）——
const PLAN_ITEM = `id, title, cover_url, recipe_details(servings, ingredients, minutes)`
export async function listPlan(from, to) {
  const { data, error } = await supabase.from('plan_entries').select(`id, day, slot, servings, position, item_id, item:items(${PLAN_ITEM})`)
    .gte('day', from).lte('day', to).order('day').order('position').order('created_at')
  if (error) throw error
  return (data || []).map((e) => ({ ...e, item: e.item ? { ...e.item, recipe: one(e.item.recipe_details) } : null })).filter((e) => e.item)
}
export async function addPlanEntry({ day, slot, item_id, servings = 2, position = 0 }) {
  const { error } = await supabase.from('plan_entries').insert({ day, slot, item_id, servings, position })
  if (error) throw error
}
export const updatePlanEntry = (id, patch) => run(supabase.from('plan_entries').update(patch).eq('id', id))
export const deletePlanEntry = (id) => run(supabase.from('plan_entries').delete().eq('id', id))
// 把 [from, to] 这段的计划整段复制到往后 shiftDays 天
export async function copyPlan(from, to, shiftDays) {
  const rows = await run(supabase.from('plan_entries').select('day, slot, item_id, servings, position').gte('day', from).lte('day', to))
  if (!rows.length) return 0
  const add = (d) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + shiftDays); return ymd(x) }
  await run(supabase.from('plan_entries').insert(rows.map((r) => ({ ...r, day: add(r.day) }))))
  return rows.length
}
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export async function listPlanChecks() {
  const { data, error } = await supabase.from('plan_checks').select('key')
  if (error) return new Set()
  return new Set((data || []).map((r) => r.key))
}
export async function setPlanCheck(key, on) {
  if (on) await supabase.from('plan_checks').upsert({ key }, { onConflict: 'user_id,key' })
  else await supabase.from('plan_checks').delete().eq('key', key)
}

// —— 保存的购物清单（0017）——
export async function listShoppingLists() {
  const { data, error } = await supabase.from('shopping_lists').select('*').order('created_at', { ascending: false }).limit(50)
  if (error) throw error
  return data || []
}
export async function saveShoppingList(row) {
  let { data, error } = await supabase.from('shopping_lists').insert(row).select().single()
  // 还没跑 0018（没有 menu 栏位）：先不存菜单，弹窗里按日期范围现场读取
  if (error && row.menu && /menu/.test(error.message || '')) { const { menu, ...rest } = row; ({ data, error } = await supabase.from('shopping_lists').insert(rest).select().single()) }
  if (error) throw error
  return data
}
export const updateShoppingList = (id, patch) => run(supabase.from('shopping_lists').update(patch).eq('id', id))
export const deleteShoppingList = (id) => run(supabase.from('shopping_lists').delete().eq('id', id))
