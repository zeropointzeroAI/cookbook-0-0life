import { createContext, useContext, useEffect, useState } from 'react'

export const LANGS = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'English' },
  { code: 'ko', label: '한국어' },
]

// 界面文字。内容（菜谱标题等）的三语存在数据库的 jsonb 字段里，用 pick() 取。
const DICT = {
  zh: {
    'mission.nav': "我们的使命", 'mission.eyebrow': "Our Mission", 'mission.title': "不加糖，不吃加工食品，做法简单。", 'mission.lead': "我们相信好好吃饭不需要复杂。用真正的食材，少一点糖和添加剂，花不多的时间，就能做出全家都爱吃的一餐。", 'mission.p1.title': "无糖", 'mission.p1.body': "不额外加糖。甜味来自水果、蔬菜和食材本身。", 'mission.p2.title': "不吃加工食品", 'mission.p2.body': "选用看得懂配料表的原型食材，少用香肠、调味包和含添加剂的半成品。", 'mission.p3.title': "做法简单", 'mission.p3.body': "步骤少、厨具常见，下班后或周末和孩子一起，都能轻松完成。", 'mission.clean': "无糖无添加推荐", 'mission.cleanNote': "完全无糖 · 无添加", 'mission.cleanEmpty': "还没有标记为「无糖无添加」的菜谱。在编辑菜谱时勾选这个分类，就会出现在这里。", 'mission.more': "更多菜谱", 'mission.all': "全部菜谱", 
    'admin.importProducts': "批量导入商品", 'admin.products': "全部商品", 'imp.howto': "把商品文字粘贴到下面，先预览、确认后再导入。可以直接粘贴：", 'imp.fmtOrder': "Coupang「주문목록」页面全选复制的内容（会自动认出商品名和价格）", 'imp.fmtTable': "从表格复制的几列（名称、价格、链接、图片地址）", 'imp.fmtPipe': "每行：名称 | 价格 | 链接", 'imp.preview': "整理预览", 'imp.clear': "清空", 'imp.nothingFound': "没认出商品，换一种格式试试。", 'imp.defaultCat': "默认分类", 'imp.useDefault': "用默认分类", 'imp.cat': "分类", 'imp.toPartners': "自动换成 Partners 链接（{n} 个）", 'imp.linksDone': "已换成 Partners 链接：{n} 个。", 'imp.linksUnavailable': "自动换链接还没开通（需要 Partners API 钥匙），可以先手动粘贴 Partners 链接。", 'imp.include': "导入这个", 'imp.name': "商品名", 'imp.price': "价格（₩）", 'imp.brand': "品牌", 'imp.link': "购买链接（Partners）", 'imp.image': "图片地址（可空）", 'imp.ing': "关联食材（可空）", 'imp.dup': "已经有同名或同链接的商品，默认不导入。", 'imp.import': "导入 {n} 个商品", 'imp.noLinkNote': "没有链接的商品不会显示购买按钮，之后可以在下面补。", 'imp.done': "已导入 {n} 个商品。", 'imp.failed': "失败：", 'pm.search': "搜索商品名", 'pm.count': "共 {n} 个，其中隐藏 {h} 个", 'pm.hidden': "已隐藏", 'pm.save': "保存", 'pm.show': "显示", 'pm.hide': "隐藏", 'pm.delete': "删除", 'pm.confirmDelete': "确定删除「{name}」吗？排行榜和食材里的这个商品也会一起去掉，不能恢复。", 
    'editor.editTitle': "编辑菜谱", 'editor.back': "返回", 'editor.writingIn': "正在填写：", 'editor.langHint': "每种语言都可以手动填写；切换语言后，下面所有文字框都会换成那种语言。AI 翻译只会补空着的地方，不会改你写好的内容。", 'editor.aiTranslate': "AI 补全其他语言", 'editor.translating': "翻译中…", 'editor.translated': "已补全空着的语言，请检查一下。", 'editor.nothingToTranslate': "其他语言都填好了，没有需要翻译的。", 'editor.aiUnavailable': "AI 翻译还没开通，可以先手动填写。", 'editor.title': "菜名", 'editor.summary': "简介", 'editor.cover': "封面图", 'editor.uploadImage': "上传图片", 'editor.changeImage': "换一张", 'editor.removeImage': "移除", 'editor.minutes': "用时（分钟）", 'editor.servings': "几人份", 'editor.difficulty': "难度", 'editor.cuisine': "菜系", 'editor.categories': "分类", 'editor.ingHint': "份量、单位、名称分开填。名称里有食材库的词会自动加下划线。", 'editor.pasteMany': "粘贴多行", 'editor.addLines': "加入清单", 'editor.cancel': "取消", 'editor.amount': "份量", 'editor.unit': "单位", 'editor.ingName': "食材名称", 'editor.buyBtn': "购买按钮", 'editor.buyAuto': "自动（排行第 1）", 'editor.buyCustom': "自定义链接", 'editor.buyNone': "不显示", 'editor.addIng': "加一行食材", 'editor.stepPh': "这一步怎么做", 'editor.addStep': "加一步", 'editor.isDraft': "草稿：只有你和管理员能看到", 'editor.isPublished': "已发布：所有人可见", 'editor.saveDraft': "存草稿", 'editor.publish': "发布", 'editor.delete': "删除菜谱", 'editor.confirmDelete': "确定删除这个菜谱吗？删除后不能恢复。", 'editor.needTitle': "请至少用一种语言填写菜名。", 'editor.needContent': "发布前至少要有一行食材和一个步骤。", 'editor.noPermission': "只有作者和管理员可以编辑这个菜谱。", 
    'ingredient.detail': '详情', 'ingredient.affiliateNote': '购买按钮含联盟链接，通过链接购买不影响你的价格。',
    'nav.rankings': '排行榜', 'rank.title': '排行榜', 'rank.subtitle': '我们亲自用过、比过之后排出来的榜单。', 'rank.other': '其他',
    'rank.all': '全部榜单 →', 'rank.name': '榜单名称', 'rank.category': '大品类', 'rank.blurb': '一句话说明（可空）', 'rank.hide': '隐藏这个榜单',
    'rank.reason': '上榜理由（可空）', 'rank.addProduct': '加入产品', 'rank.pick': '选择一个产品…', 'rank.add': '新建榜单', 'rank.confirmDelete': '确定删除这个榜单？',
    'admin.rankings': '排行榜',
    'nav.products': '好物清单',
    'admin.editHero': '编辑轮播图', 'admin.hero': '首页轮播 KV', 'admin.editLang': '正在编辑的语言', 'admin.uploadImage': '上传图片',
    'admin.showSlide': '在首页显示', 'admin.delete': '删除', 'admin.eyebrow': '小标题', 'admin.heroTitle': '标题', 'admin.heroSubtitle': '副标题',
    'admin.cta1': '主按钮文字', 'admin.cta2': '次按钮文字', 'admin.link': '链接', 'admin.addSlide': '添加一张', 'admin.save': '保存全部', 'admin.saved': '已保存',
    'shelf.hint': '把卡片拖进下面的分类盒；点一下卡片打开菜谱。手机上长按卡片再拖。', 'shelf.scatter': '散落', 'shelf.grid': '整齐',
    'shelf.auto': '自动归类', 'shelf.dump': '全部倒回桌面', 'shelf.undo': '撤销', 'shelf.newCat': '新分类', 'shelf.newCatPh': '例如：减脂餐',
    'shelf.add': '添加', 'shelf.deskEmpty': '桌面清空了，所有菜谱都已归类。', 'shelf.dropHere': '拖到这里', 'shelf.delete': '删除分类', 'shelf.empty': '空',
    'shelf.savedAccount': '分类已保存到你的账号，换设备也在。', 'shelf.savedLocal': '分类暂存在这台浏览器里；登录后会同步到账号。',
    'card.by': 'by', 'card.serves': '份量', 'difficulty.easy': '简单', 'difficulty.medium': '中等', 'difficulty.hard': '困难',
    'home.top': '精选菜谱', 'home.all': '全部菜谱 →', 'home.seeList': '查看清单 →', 'home.discover': '发现更多',
    'list.recipes': '全部菜谱', 'list.products': '好物清单', 'list.all': '全部', 'list.empty': '这里还没有内容。',
    'recipe.print': '打印 / 存为 A4 PDF', 'recipe.download': '下载 PDF', 'recipe.back': '← 菜谱',
    'recipe.needs': '所需食材与推荐厨具', 'recipe.servings': '份量', 'recipe.ingredientList': '食材清单',
    'recipe.ingredients': '推荐食材', 'recipe.kitchenware': '推荐厨具', 'recipe.method': '做法',
    'recipe.bookmark': '收藏', 'recipe.bookmarked': '已收藏', 'recipe.edit': '编辑', 'recipe.noRatings': '还没有评分',
    'recipe.ratings': '个评分', 'recipe.signInToRate': '登录后可以评分和收藏', 'recipe.notFound': '找不到这道菜谱。',
    'product.buy': '去 Coupang 购买', 'product.buyOn': '去购买 ·', 'product.buyGeneric': '去购买', 'product.usedIn': '用到它的菜谱', 'product.specs': '规格',
    'product.affiliate': '本页含联盟链接，你通过链接购买时本站可能获得佣金，不影响你的价格。', 'product.notFound': '找不到这个产品。',
    'ingredient.ranking': '推荐商品', 'ingredient.sortRecommended': '推荐', 'ingredient.sortUnit': '每 100g 最便宜',
    'ingredient.sortSales': '销量最高', 'ingredient.per100': '/ 100g', 'ingredient.sold': '已售', 'ingredient.none': '还没有关联商品。',
    'auth.subtitle': '登录后可以收藏菜谱、整理菜谱夹、发布自己的菜谱。',
    'auth.sideTitle': '你的菜谱，都收在这里', 'auth.sideBody': '书上的、网上的、家里传下来的，一个地方全装下。',
    'auth.checkTitle': '去邮箱看看', 'auth.useOther': '换一个邮箱',
    'auth.terms': '登录即表示你同意本站的条款。', 'auth.termsLink': '使用条款', 'auth.privacyLink': '隐私政策',
    'nav.home': '首页', 'nav.recipes': '全部菜谱', 'nav.shelf': '我的菜谱夹', 'nav.admin': '管理后台',
    'auth.signIn': '登录', 'auth.signOut': '退出登录', 'auth.title': '欢迎来到 Cook Book',
    'auth.emailLabel': '邮箱', 'auth.emailHint': '我们会给你发一封邮件，点里面的链接即可登录，不需要密码。',
    'auth.sendLink': '发送登录链接', 'auth.sent': '登录链接已发到（没收到的话看看垃圾邮件）：',
    'auth.google': '用 Google 登录', 'auth.or': '或',
    'home.eyebrow': 'Cook with AI', 'home.title': 'Keep your favorite recipes',
    'home.subtitle': '无论在书里还是网上看到的菜谱，都收在一个地方。',
    'home.add': '添加我的菜谱', 'home.browse': '看看别人的菜谱',
    'home.p0': '网站正在搭建中：首页轮播、瀑布流和菜谱夹会在下一期（P1）上线。',
    'admin.title': '管理后台', 'admin.members': '成员与角色', 'admin.onlyAdmins': '只有管理员可以查看这个页面。',
    'admin.grantTitle': '任命管理员', 'admin.grantHint': '输入对方注册时用的邮箱。对方需要先登录过一次网站。',
    'admin.grant': '设为管理员', 'admin.revoke': '撤销管理员', 'admin.onlySuper': '只有超级管理员可以任命或撤销管理员。',
    'admin.role.super': '超级管理员', 'admin.role.admin': '管理员', 'admin.role.member': '成员',
    'admin.joined': '加入时间', 'admin.empty': '还没有成员。',
    'setup.title': '还差一步：连接数据库', 'setup.body': '在 src/config.js 里填入 Supabase 的 Project URL 和 anon key 后，登录和数据功能就会启用。',
    'common.loading': '加载中…', 'common.error': '出错了：',
  },
  en: {
    'mission.nav': "Our Mission", 'mission.eyebrow': "Our Mission", 'mission.title': "No sugar. No processed food. Easy to cook.", 'mission.lead': "We believe eating well doesn’t have to be complicated. Real ingredients, less sugar and fewer additives, and not much time — that’s all it takes to make a meal the whole family loves.", 'mission.p1.title': "No sugar", 'mission.p1.body': "No added sugar. Sweetness comes from fruit, vegetables and the ingredients themselves.", 'mission.p2.title': "No processed food", 'mission.p2.body': "Whole ingredients with labels you can read — fewer sausages, seasoning packets and ready-made mixes full of additives.", 'mission.p3.title': "Easy to cook", 'mission.p3.body': "Few steps and everyday kitchen tools, so it works after work or on a weekend with the kids.", 'mission.clean': "No sugar, no additives", 'mission.cleanNote': "Zero sugar · no additives", 'mission.cleanEmpty': "No recipes are tagged “No sugar, no additives” yet. Tick that category when editing a recipe and it will appear here.", 'mission.more': "More recipes", 'mission.all': "All recipes", 
    'admin.importProducts': "Import products", 'admin.products': "All products", 'imp.howto': "Paste product text below, preview it, then import. You can paste:", 'imp.fmtOrder': "A select-all copy of your Coupang 「주문목록」 (order list) page — names and prices are picked out automatically", 'imp.fmtTable': "Columns copied from a spreadsheet (name, price, link, image URL)", 'imp.fmtPipe': "One per line: name | price | link", 'imp.preview': "Preview", 'imp.clear': "Clear", 'imp.nothingFound': "No products found. Try another format.", 'imp.defaultCat': "Default category", 'imp.useDefault': "Use default", 'imp.cat': "Category", 'imp.toPartners': "Convert to Partners links ({n})", 'imp.linksDone': "Converted {n} links to Partners links.", 'imp.linksUnavailable': "Automatic links aren’t set up yet (needs Partners API keys). Paste Partners links by hand for now.", 'imp.include': "Import this", 'imp.name': "Product name", 'imp.price': "Price (₩)", 'imp.brand': "Brand", 'imp.link': "Buy link (Partners)", 'imp.image': "Image URL (optional)", 'imp.ing': "Link to ingredient (optional)", 'imp.dup': "A product with this name or link already exists, so it’s unticked.", 'imp.import': "Import {n} products", 'imp.noLinkNote': "Products without a link won’t show a buy button. You can add it below later.", 'imp.done': "Imported {n} products.", 'imp.failed': "Failed:", 'pm.search': "Search products", 'pm.count': "{n} products, {h} hidden", 'pm.hidden': "Hidden", 'pm.save': "Save", 'pm.show': "Show", 'pm.hide': "Hide", 'pm.delete': "Delete", 'pm.confirmDelete': "Delete “{name}”? It will also be removed from rankings and ingredients. This can’t be undone.", 
    'editor.editTitle': "Edit recipe", 'editor.back': "Back", 'editor.writingIn': "Writing in:", 'editor.langHint': "You can type every language by hand. Switching language switches all the text boxes below. AI translation only fills empty boxes and never changes what you wrote.", 'editor.aiTranslate': "AI: fill other languages", 'editor.translating': "Translating…", 'editor.translated': "Empty languages filled in. Please check them.", 'editor.nothingToTranslate': "All languages are already filled in.", 'editor.aiUnavailable': "AI translation isn’t set up yet. You can type the other languages by hand.", 'editor.title': "Title", 'editor.summary': "Summary", 'editor.cover': "Cover image", 'editor.uploadImage': "Upload image", 'editor.changeImage': "Change", 'editor.removeImage': "Remove", 'editor.minutes': "Time (min)", 'editor.servings': "Servings", 'editor.difficulty': "Difficulty", 'editor.cuisine': "Cuisine", 'editor.categories': "Categories", 'editor.ingHint': "Amount, unit and name go in separate boxes. Words that match the ingredient library get underlined automatically.", 'editor.pasteMany': "Paste lines", 'editor.addLines': "Add to list", 'editor.cancel': "Cancel", 'editor.amount': "Amount", 'editor.unit': "Unit", 'editor.ingName': "Ingredient", 'editor.buyBtn': "Buy button", 'editor.buyAuto': "Auto (#1)", 'editor.buyCustom': "Custom link", 'editor.buyNone': "Hide", 'editor.addIng': "Add ingredient", 'editor.stepPh': "What to do in this step", 'editor.addStep': "Add step", 'editor.isDraft': "Draft: only you and admins can see it", 'editor.isPublished': "Published: visible to everyone", 'editor.saveDraft': "Save draft", 'editor.publish': "Publish", 'editor.delete': "Delete recipe", 'editor.confirmDelete': "Delete this recipe? This can’t be undone.", 'editor.needTitle': "Add a title in at least one language.", 'editor.needContent': "Add at least one ingredient and one step before publishing.", 'editor.noPermission': "Only the author and admins can edit this recipe.", 
    'ingredient.detail': 'Details', 'ingredient.affiliateNote': 'Buy buttons are affiliate links. Buying through them doesn’t change your price.',
    'nav.rankings': 'Rankings', 'rank.title': 'Rankings', 'rank.subtitle': 'Ranked by hand after we used and compared them ourselves.', 'rank.other': 'Other',
    'rank.all': 'All rankings →', 'rank.name': 'Ranking name', 'rank.category': 'Category', 'rank.blurb': 'One-line description (optional)', 'rank.hide': 'Hide this ranking',
    'rank.reason': 'Why it ranks (optional)', 'rank.addProduct': 'Add a product', 'rank.pick': 'Choose a product…', 'rank.add': 'New ranking', 'rank.confirmDelete': 'Delete this ranking?',
    'admin.rankings': 'Rankings',
    'nav.products': 'Products',
    'admin.editHero': 'Edit carousel', 'admin.hero': 'Homepage carousel', 'admin.editLang': 'Editing language', 'admin.uploadImage': 'Upload image',
    'admin.showSlide': 'Show on homepage', 'admin.delete': 'Delete', 'admin.eyebrow': 'Eyebrow', 'admin.heroTitle': 'Title', 'admin.heroSubtitle': 'Subtitle',
    'admin.cta1': 'Primary button', 'admin.cta2': 'Secondary button', 'admin.link': 'Link', 'admin.addSlide': 'Add slide', 'admin.save': 'Save all', 'admin.saved': 'Saved',
    'shelf.hint': 'Drag cards into the boxes below; tap a card to open it. On phones, press and hold to drag.', 'shelf.scatter': 'Scatter', 'shelf.grid': 'Tidy',
    'shelf.auto': 'Auto-sort', 'shelf.dump': 'Empty all boxes', 'shelf.undo': 'Undo', 'shelf.newCat': 'New box', 'shelf.newCatPh': 'e.g. Weeknight',
    'shelf.add': 'Add', 'shelf.deskEmpty': 'Desk is clear — every recipe is sorted.', 'shelf.dropHere': 'Drop here', 'shelf.delete': 'Delete box', 'shelf.empty': 'empty',
    'shelf.savedAccount': 'Saved to your account across devices.', 'shelf.savedLocal': 'Saved in this browser; sign in to sync to your account.',
    'card.by': 'by', 'card.serves': 'serves', 'difficulty.easy': 'Easy', 'difficulty.medium': 'Medium', 'difficulty.hard': 'Hard',
    'home.top': 'Top recipes', 'home.all': 'All recipes →', 'home.seeList': 'See list →', 'home.discover': 'Discover',
    'list.recipes': 'All recipes', 'list.products': 'Products', 'list.all': 'All', 'list.empty': 'Nothing here yet.',
    'recipe.print': 'Print / Save as A4 PDF', 'recipe.download': 'Download PDF', 'recipe.back': '← Recipes',
    'recipe.needs': 'Required Ingredients & Recommended Kitchenware', 'recipe.servings': 'Servings', 'recipe.ingredientList': 'Ingredient list',
    'recipe.ingredients': 'Ingredients', 'recipe.kitchenware': 'Kitchenware', 'recipe.method': 'Method',
    'recipe.bookmark': 'Bookmark', 'recipe.bookmarked': 'Bookmarked', 'recipe.edit': 'Edit', 'recipe.noRatings': 'No ratings yet',
    'recipe.ratings': 'ratings', 'recipe.signInToRate': 'Sign in to rate and bookmark', 'recipe.notFound': 'Recipe not found.',
    'product.buy': 'Buy on Coupang', 'product.buyOn': 'Buy on', 'product.buyGeneric': 'Buy', 'product.usedIn': 'Used in recipes', 'product.specs': 'Specs',
    'product.affiliate': 'This page contains affiliate links. We may earn a commission at no extra cost to you.', 'product.notFound': 'Product not found.',
    'ingredient.ranking': 'Ranking', 'ingredient.sortRecommended': 'Recommended', 'ingredient.sortUnit': 'Cheapest per 100 g',
    'ingredient.sortSales': 'Best selling', 'ingredient.per100': '/ 100 g', 'ingredient.sold': 'Sold', 'ingredient.none': 'No products linked yet.',
    'auth.subtitle': 'Sign in to save recipes, organize your recipe box and share your own.',
    'auth.sideTitle': 'All your recipes, in one place', 'auth.sideBody': 'From cookbooks, the web, or your family — keep them together.',
    'auth.checkTitle': 'Check your email', 'auth.useOther': 'Use a different email',
    'auth.terms': 'By signing in you agree to our terms.', 'auth.termsLink': 'Terms of Service', 'auth.privacyLink': 'Privacy Policy',
    'nav.home': 'Home', 'nav.recipes': 'All recipes', 'nav.shelf': 'My recipe box', 'nav.admin': 'Admin',
    'auth.signIn': 'Sign in', 'auth.signOut': 'Sign out', 'auth.title': 'Welcome to Cook Book',
    'auth.emailLabel': 'Email', 'auth.emailHint': "We'll email you a link. Click it to sign in — no password needed.",
    'auth.sendLink': 'Email me a sign-in link', 'auth.sent': 'We sent a sign-in link (check spam too) to',
    'auth.google': 'Continue with Google', 'auth.or': 'or',
    'home.eyebrow': 'Cook with AI', 'home.title': 'Keep your favorite recipes',
    'home.subtitle': 'Whatever you find in books or online, let’s keep everything in one place.',
    'home.add': 'Add my recipe', 'home.browse': 'View others recipes',
    'home.p0': 'Under construction: the hero carousel, masonry feed and recipe box arrive in the next phase (P1).',
    'admin.title': 'Admin', 'admin.members': 'Members & roles', 'admin.onlyAdmins': 'Only admins can view this page.',
    'admin.grantTitle': 'Make someone an admin', 'admin.grantHint': 'Enter the email they signed up with. They need to have signed in once.',
    'admin.grant': 'Make admin', 'admin.revoke': 'Remove admin', 'admin.onlySuper': 'Only the super admin can add or remove admins.',
    'admin.role.super': 'Super admin', 'admin.role.admin': 'Admin', 'admin.role.member': 'Member',
    'admin.joined': 'Joined', 'admin.empty': 'No members yet.',
    'setup.title': 'One step left: connect the database', 'setup.body': 'Fill in the Supabase Project URL and anon key in src/config.js to turn on sign-in and data.',
    'common.loading': 'Loading…', 'common.error': 'Something went wrong: ',
  },
  ko: {
    'mission.nav': "우리의 미션", 'mission.eyebrow': "Our Mission", 'mission.title': "설탕 없이, 가공식품 없이, 간단하게.", 'mission.lead': "잘 먹는 건 복잡하지 않아도 된다고 믿어요. 진짜 재료로, 설탕과 첨가물은 줄이고, 시간은 조금만 들여서 온 가족이 좋아하는 한 끼를 만들어요.", 'mission.p1.title': "무설탕", 'mission.p1.body': "설탕을 따로 넣지 않아요. 단맛은 과일, 채소, 재료 자체에서 나와요.", 'mission.p2.title': "가공식품 없이", 'mission.p2.body': "성분표를 읽을 수 있는 원재료를 써요. 소시지, 양념 팩, 첨가물이 든 반조리 식품은 줄여요.", 'mission.p3.title': "간단한 요리", 'mission.p3.body': "단계는 적고 도구는 평범해서, 퇴근 후나 주말에 아이와 함께도 쉽게 만들 수 있어요.", 'mission.clean': "무설탕·무첨가 추천", 'mission.cleanNote': "설탕 0 · 첨가물 0", 'mission.cleanEmpty': "아직 「무설탕·무첨가」로 표시된 레시피가 없어요. 레시피를 수정할 때 이 분류를 선택하면 여기에 나와요.", 'mission.more': "레시피 더 보기", 'mission.all': "전체 레시피", 
    'admin.importProducts': "상품 일괄 등록", 'admin.products': "전체 상품", 'imp.howto': "상품 내용을 아래에 붙여넣고, 미리보기로 확인한 뒤 등록하세요. 이런 걸 붙여넣을 수 있어요:", 'imp.fmtOrder': "쿠팡 「주문목록」 페이지를 전체 선택해 복사한 내용 (상품명과 가격을 자동으로 찾아요)", 'imp.fmtTable': "표에서 복사한 열 (이름, 가격, 링크, 이미지 주소)", 'imp.fmtPipe': "한 줄에 하나: 이름 | 가격 | 링크", 'imp.preview': "미리보기", 'imp.clear': "비우기", 'imp.nothingFound': "상품을 찾지 못했어요. 다른 형식으로 해 보세요.", 'imp.defaultCat': "기본 분류", 'imp.useDefault': "기본 분류 사용", 'imp.cat': "분류", 'imp.toPartners': "파트너스 링크로 바꾸기 ({n}개)", 'imp.linksDone': "파트너스 링크로 {n}개 바꿨어요.", 'imp.linksUnavailable': "자동 링크가 아직 설정되지 않았어요 (파트너스 API 키 필요). 지금은 파트너스 링크를 직접 붙여넣어 주세요.", 'imp.include': "등록하기", 'imp.name': "상품명", 'imp.price': "가격(₩)", 'imp.brand': "브랜드", 'imp.link': "구매 링크 (파트너스)", 'imp.image': "이미지 주소 (선택)", 'imp.ing': "재료 연결 (선택)", 'imp.dup': "같은 이름이나 링크의 상품이 이미 있어서 체크를 해제했어요.", 'imp.import': "상품 {n}개 등록", 'imp.noLinkNote': "링크가 없는 상품은 구매 버튼이 안 보여요. 나중에 아래에서 추가할 수 있어요.", 'imp.done': "상품 {n}개를 등록했어요.", 'imp.failed': "실패:", 'pm.search': "상품 검색", 'pm.count': "모두 {n}개, 숨김 {h}개", 'pm.hidden': "숨김", 'pm.save': "저장", 'pm.show': "보이기", 'pm.hide': "숨기기", 'pm.delete': "삭제", 'pm.confirmDelete': "「{name}」을(를) 삭제할까요? 랭킹과 재료에서도 함께 빠지고, 되돌릴 수 없어요.", 
    'editor.editTitle': "레시피 수정", 'editor.back': "돌아가기", 'editor.writingIn': "작성 언어:", 'editor.langHint': "모든 언어를 직접 입력할 수 있어요. 언어를 바꾸면 아래 입력칸이 모두 그 언어로 바뀝니다. AI 번역은 빈칸만 채우고, 직접 쓴 내용은 바꾸지 않아요.", 'editor.aiTranslate': "AI로 다른 언어 채우기", 'editor.translating': "번역 중…", 'editor.translated': "빈 언어를 채웠어요. 한번 확인해 주세요.", 'editor.nothingToTranslate': "모든 언어가 이미 채워져 있어요.", 'editor.aiUnavailable': "AI 번역이 아직 설정되지 않았어요. 직접 입력해 주세요.", 'editor.title': "요리 이름", 'editor.summary': "소개", 'editor.cover': "대표 이미지", 'editor.uploadImage': "이미지 올리기", 'editor.changeImage': "바꾸기", 'editor.removeImage': "삭제", 'editor.minutes': "시간(분)", 'editor.servings': "인분", 'editor.difficulty': "난이도", 'editor.cuisine': "요리 종류", 'editor.categories': "분류", 'editor.ingHint': "양, 단위, 이름을 따로 입력해요. 재료 사전에 있는 단어는 자동으로 밑줄이 생겨요.", 'editor.pasteMany': "여러 줄 붙여넣기", 'editor.addLines': "목록에 추가", 'editor.cancel': "취소", 'editor.amount': "양", 'editor.unit': "단위", 'editor.ingName': "재료 이름", 'editor.buyBtn': "구매 버튼", 'editor.buyAuto': "자동(1위 상품)", 'editor.buyCustom': "직접 링크", 'editor.buyNone': "숨기기", 'editor.addIng': "재료 추가", 'editor.stepPh': "이 단계에서 할 일", 'editor.addStep': "단계 추가", 'editor.isDraft': "임시저장: 나와 관리자만 볼 수 있어요", 'editor.isPublished': "게시됨: 모두 볼 수 있어요", 'editor.saveDraft': "임시저장", 'editor.publish': "게시", 'editor.delete': "레시피 삭제", 'editor.confirmDelete': "이 레시피를 삭제할까요? 되돌릴 수 없어요.", 'editor.needTitle': "요리 이름을 한 가지 언어 이상으로 입력해 주세요.", 'editor.needContent': "게시하려면 재료 한 줄과 단계 하나가 필요해요.", 'editor.noPermission': "작성자와 관리자만 수정할 수 있어요.", 
    'ingredient.detail': '자세히', 'ingredient.affiliateNote': '구매 버튼은 제휴 링크이며, 가격에는 영향이 없습니다.',
    'nav.rankings': '랭킹', 'rank.title': '랭킹', 'rank.subtitle': '직접 써보고 비교한 뒤 매긴 순위입니다.', 'rank.other': '기타',
    'rank.all': '전체 랭킹 →', 'rank.name': '랭킹 이름', 'rank.category': '대분류', 'rank.blurb': '한 줄 설명 (선택)', 'rank.hide': '이 랭킹 숨기기',
    'rank.reason': '선정 이유 (선택)', 'rank.addProduct': '상품 추가', 'rank.pick': '상품 선택…', 'rank.add': '새 랭킹', 'rank.confirmDelete': '이 랭킹을 삭제할까요?',
    'admin.rankings': '랭킹',
    'nav.products': '추천 상품',
    'admin.editHero': '배너 편집', 'admin.hero': '메인 배너', 'admin.editLang': '편집 중인 언어', 'admin.uploadImage': '이미지 업로드',
    'admin.showSlide': '메인에 표시', 'admin.delete': '삭제', 'admin.eyebrow': '작은 제목', 'admin.heroTitle': '제목', 'admin.heroSubtitle': '부제목',
    'admin.cta1': '주 버튼', 'admin.cta2': '보조 버튼', 'admin.link': '링크', 'admin.addSlide': '슬라이드 추가', 'admin.save': '모두 저장', 'admin.saved': '저장됨',
    'shelf.hint': '카드를 아래 상자로 끌어다 놓으세요. 카드를 누르면 레시피가 열려요. 휴대폰에서는 길게 눌러 끌어요.', 'shelf.scatter': '흩어놓기', 'shelf.grid': '정렬',
    'shelf.auto': '자동 분류', 'shelf.dump': '모두 꺼내기', 'shelf.undo': '되돌리기', 'shelf.newCat': '새 상자', 'shelf.newCatPh': '예: 다이어트',
    'shelf.add': '추가', 'shelf.deskEmpty': '모든 레시피가 분류되었어요.', 'shelf.dropHere': '여기에 놓기', 'shelf.delete': '상자 삭제', 'shelf.empty': '비어 있음',
    'shelf.savedAccount': '계정에 저장되어 다른 기기에서도 보여요.', 'shelf.savedLocal': '이 브라우저에 저장돼요. 로그인하면 계정에 동기화돼요.',
    'card.by': 'by', 'card.serves': '인분', 'difficulty.easy': '쉬움', 'difficulty.medium': '보통', 'difficulty.hard': '어려움',
    'home.top': '인기 레시피', 'home.all': '전체 레시피 →', 'home.seeList': '목록 보기 →', 'home.discover': '더 둘러보기',
    'list.recipes': '전체 레시피', 'list.products': '추천 상품', 'list.all': '전체', 'list.empty': '아직 내용이 없어요.',
    'recipe.print': '인쇄 / A4 PDF로 저장', 'recipe.download': 'PDF 다운로드', 'recipe.back': '← 레시피',
    'recipe.needs': '필요한 재료와 추천 주방용품', 'recipe.servings': '인분', 'recipe.ingredientList': '재료 목록',
    'recipe.ingredients': '추천 재료', 'recipe.kitchenware': '추천 주방용품', 'recipe.method': '만드는 법',
    'recipe.bookmark': '북마크', 'recipe.bookmarked': '북마크됨', 'recipe.edit': '편집', 'recipe.noRatings': '아직 평점이 없어요',
    'recipe.ratings': '개 평점', 'recipe.signInToRate': '로그인하면 평점과 북마크를 남길 수 있어요', 'recipe.notFound': '레시피를 찾을 수 없어요.',
    'product.buy': '쿠팡에서 구매', 'product.buyOn': '구매하기 ·', 'product.buyGeneric': '구매하기', 'product.usedIn': '이 상품을 쓰는 레시피', 'product.specs': '사양',
    'product.affiliate': '이 페이지에는 제휴 링크가 있어 구매 시 사이트가 수수료를 받을 수 있습니다. 가격에는 영향이 없습니다.', 'product.notFound': '상품을 찾을 수 없어요.',
    'ingredient.ranking': '추천 상품', 'ingredient.sortRecommended': '추천순', 'ingredient.sortUnit': '100g당 최저가',
    'ingredient.sortSales': '판매량순', 'ingredient.per100': '/ 100g', 'ingredient.sold': '판매', 'ingredient.none': '연결된 상품이 아직 없어요.',
    'auth.subtitle': '로그인하면 레시피 저장, 레시피함 정리, 나만의 레시피 공유를 할 수 있어요.',
    'auth.sideTitle': '모든 레시피를 한곳에', 'auth.sideBody': '책, 인터넷, 집안 레시피까지 모두 모아두세요.',
    'auth.checkTitle': '메일함을 확인하세요', 'auth.useOther': '다른 이메일 사용',
    'auth.terms': '로그인하면 약관에 동의하는 것으로 간주됩니다.', 'auth.termsLink': '이용약관', 'auth.privacyLink': '개인정보처리방침',
    'nav.home': '홈', 'nav.recipes': '전체 레시피', 'nav.shelf': '내 레시피함', 'nav.admin': '관리자',
    'auth.signIn': '로그인', 'auth.signOut': '로그아웃', 'auth.title': 'Cook Book에 오신 걸 환영해요',
    'auth.emailLabel': '이메일', 'auth.emailHint': '이메일로 로그인 링크를 보내드려요. 비밀번호는 필요 없어요.',
    'auth.sendLink': '로그인 링크 받기', 'auth.sent': '로그인 링크를 보냈어요 (스팸함도 확인하세요):',
    'auth.google': 'Google로 계속하기', 'auth.or': '또는',
    'home.eyebrow': 'Cook with AI', 'home.title': 'Keep your favorite recipes',
    'home.subtitle': '책이나 온라인에서 찾은 레시피를 한곳에 모아두세요.',
    'home.add': '내 레시피 추가', 'home.browse': '다른 레시피 보기',
    'home.p0': '사이트 준비 중: 메인 배너, 메이슨리 피드, 레시피함은 다음 단계(P1)에서 열립니다.',
    'admin.title': '관리자', 'admin.members': '회원과 역할', 'admin.onlyAdmins': '관리자만 볼 수 있는 페이지입니다.',
    'admin.grantTitle': '관리자 지정', 'admin.grantHint': '상대방이 가입한 이메일을 입력하세요. 한 번 이상 로그인한 적이 있어야 합니다.',
    'admin.grant': '관리자로 지정', 'admin.revoke': '관리자 해제', 'admin.onlySuper': '최고 관리자만 관리자를 지정하거나 해제할 수 있습니다.',
    'admin.role.super': '최고 관리자', 'admin.role.admin': '관리자', 'admin.role.member': '회원',
    'admin.joined': '가입일', 'admin.empty': '아직 회원이 없습니다.',
    'setup.title': '마지막 단계: 데이터베이스 연결', 'setup.body': 'src/config.js에 Supabase Project URL과 anon key를 넣으면 로그인과 데이터 기능이 켜집니다.',
    'common.loading': '불러오는 중…', 'common.error': '오류가 발생했어요: ',
  },
}

const I18nCtx = createContext(null)
const KEY = 'cookbook.lang'

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && DICT[saved]) return saved
  } catch { /* 无痕模式等 */ }
  const nav = (navigator.language || 'zh').slice(0, 2)
  return DICT[nav] ? nav : 'en'
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
    try { localStorage.setItem(KEY, lang) } catch { /* ignore */ }
  }, [lang])
  const t = (k) => DICT[lang][k] ?? DICT.en[k] ?? k
  // 从三语 jsonb 里取当前语言，缺了就依次退回 en / zh / 任意一种
  const pick = (obj) => (obj && (obj[lang] || obj.en || obj.zh || Object.values(obj)[0])) || ''
  return <I18nCtx.Provider value={{ lang, setLang, t, pick }}>{children}</I18nCtx.Provider>
}

export const useI18n = () => useContext(I18nCtx)
