# Cook Book · 0.0LIFE

收藏和分享菜谱的网站，后续扩展产品推荐与美妆分支。

- 前端：React + Vite + Tailwind，部署在 GitHub Pages
- 后端：Supabase（数据库、登录、图片存储）
- 语言：中文 / English / 한국어
- 框架文档：见 Claude Docs「0.0LIFE Cook Book 网站框架」

## 一次性设置

### 1. 建数据库
Supabase 后台 → **SQL Editor** → New query → 粘贴 `supabase/migrations/0001_init.sql` 全部内容 → **Run**。
（可以重复运行，不会丢数据。）

### 2. 设置登录跳转地址
Supabase 后台 → **Authentication → URL Configuration**：
- **Site URL**：`https://zeropointzeroai.github.io/cookbook-0-0life/`
- **Redirect URLs** 添加：`https://zeropointzeroai.github.io/cookbook-0-0life/**` 和 `http://localhost:5173/**`

### 3. 打开 GitHub Pages
GitHub 仓库 → **Settings → Pages** → Source 选 **GitHub Actions**。
之后每次 `main` 有新提交都会自动发布。

### 4.（可选）每周备份
仓库 **Settings → Secrets and variables → Actions** 添加：
- `SUPABASE_DB_URL`：Supabase → Connect → Session pooler 连接串
- `BACKUP_PASSPHRASE`：自己设的加密密码

### 5.（可选）Google 登录
Supabase → Authentication → Providers → Google，填入 Google Cloud 的 OAuth Client ID / Secret，
然后把 `src/config.js` 里的 `GOOGLE_LOGIN_ENABLED` 改成 `true`。

## 权限
- 超级管理员：`0.0zeropointlife@gmail.com`（写在数据库函数 `is_super_admin()` 里），唯一能任命/撤销管理员的人
- 管理员：编辑首页 KV、分类、精选，上架产品，管理任何内容
- 成员：发布自己的菜谱、收藏、评分、关注、聊天
- 所有权限都在数据库 RLS 层校验

## 本地开发
```bash
npm install
npm run dev        # http://localhost:5173/cookbook-0-0life/
```

## 自动任务
| 任务 | 时间 | 作用 |
| --- | --- | --- |
| Deploy to GitHub Pages | 每次推送 main | 构建并发布网站 |
| Supabase keepalive | 每天 | 防止免费项目闲置暂停 |
| Weekly database backup | 每周 | 加密备份数据库（需配置 secrets） |
