# 技术设计文档（TECH_DESIGN）

> 对应 PRD v1.0。本文说明用什么技术实现、代码如何组织、数据怎么存、有哪些需要注意的技术点。

---

## 1. 技术栈及理由

| 层 | 选型 | 版本 | 理由 |
|---|---|---|---|
| 框架 | React | 19.3 | 课程指定；组件化；生态成熟 |
| 语言 | TypeScript | 6.0 | 前后台共用一套数据类型；6.0 是 typescript-eslint 当前支持的最新版本 |
| 构建 | Vite（`@vitejs/plugin-react`） | 8.x | 启动快；`base` 适配 GitHub Pages 子路径；按需分包 |
| 样式 | Tailwind CSS v4（`@tailwindcss/vite`） | 4.3 | 原子类布局快；`@theme` 生成 CSS 变量，运行时覆盖即可切换强调色 |
| 路由 | React Router 声明式 `BrowserRouter` | 8.5 | 干净的 URL；`basename` 适配子路径；嵌套路由隔离前后台布局 |
| Markdown | react-markdown + remark-gfm + rehype-slug | 10 / 4 / 6 | 默认不渲染原始 HTML，后台输入也安全；支持 GFM；标题自动生成 id |
| 代码高亮 | lowlight（highlight.js 语法）+ 自写 rehype 插件 | 3 / 11 | 全部本地依赖；只注册用到的语言，体积可控 |
| 校验 | zod | 4.6 | 表单、接口入参、备份导入共用同一套 schema；内置中文错误信息 |
| 图标 | lucide-react（界面图标）、simple-icons（技术品牌图标） | — | 按需引入、可 tree-shaking；不是 UI 组件库 |
| 单元测试 | Vitest + Testing Library + jsdom | 5.x | 与 Vite 共用配置和转换管线 |
| 冒烟测试 | puppeteer-core + 系统 Chrome（headless） | 25.x | 不额外下载浏览器；多宽度检查报错与横向滚动 |
| 规范 | ESLint 10（typescript-eslint、react-hooks、react-refresh、jsx-a11y-x）+ Prettier | — | 统一风格，静态检查可访问性问题 |
| 部署 | GitHub Actions + GitHub Pages | — | 免费；推送即发布 |

**刻意不用的东西**：重型 UI 组件库（MUI/Ant Design 等）、CSS-in-JS、状态管理库（数据量小，Context 足够）、网络字体与 CDN。

---

## 2. 项目结构

```
day4-portfolio/
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署
├── public/
│   ├── 404.html                   # spa-github-pages：把深链接转成查询参数
│   ├── favicon.svg
│   └── .nojekyll
├── scripts/smoke.mjs              # puppeteer-core 冒烟测试（多宽度 + 深链接）
├── src/
│   ├── main.tsx                   # 入口：预加载站点数据后再渲染
│   ├── App.tsx                    # 顶层路由：前台布局 + /admin/*（懒加载）
│   ├── index.css                  # Tailwind 入口、主题变量、Markdown/打印样式
│   ├── types/                     # Profile / Skill / Project / Post / Message / Settings 等类型
│   ├── api/                       # 统一接口层（当前为 localStorage 实现）
│   │   ├── index.ts               # 对外导出 api 对象
│   │   ├── storage.ts             # localStorage 封装（不可用时退化为内存）
│   │   ├── db.ts                  # 初始化、内容种子同步、版本元数据
│   │   ├── session.ts             # token 读写与鉴权
│   │   ├── auth.ts / profile.ts / skills.ts / projects.ts / posts.ts
│   │   ├── messages.ts / settings.ts / backup.ts / system.ts
│   │   ├── events.ts              # 数据变更事件（含跨标签页 storage 事件）
│   │   └── errors.ts              # ApiError
│   ├── data/                      # 默认数据（集中配置在 site.config.ts）
│   ├── content/                   # 默认内容：posts/*.md、projects/*.md（含 frontmatter）
│   ├── lib/                       # 纯函数：schemas、markdown、crypto、color、format…
│   ├── hooks/                     # useDocumentTitle、useReducedMotion、useZodForm…
│   ├── context/                   # 站点数据、toast、确认框
│   ├── components/                # 前台组件（layout / home / markdown / ui …）
│   ├── pages/                     # 前台页面
│   ├── admin/                     # 后台：AdminApp、布局、鉴权、页面、表单组件
│   └── test/                      # 测试初始化与工具
├── PRD.md / TECH_DESIGN.md / AGENTS.md / README.md / DEMO.md
└── vite.config.ts / eslint.config.js / tsconfig*.json
```

## 3. 路由设计

| 路径 | 页面 | 说明 |
|---|---|---|
| `/` | 首页 | Hero、`#about`、`#skills`、`#projects`（精选）、`#blog`（最新）、`#contact` |
| `/projects` | 项目列表 | `?tag=` 标签筛选 |
| `/projects/:slug` | 项目详情 | |
| `/blog` | 博客列表 | `?tag=`、`?q=` |
| `/blog/:slug` | 文章详情 | TOC、上一篇 / 下一篇 |
| `/resume` | 简历 | 打印样式 |
| `/admin/login` | 登录 | 不经过守卫 |
| `/admin` … | 后台 | `RequireAuth` → `AdminLayout`：`profile`、`skills`、`projects`、`projects/new`、`projects/:id/edit`、`posts`、`posts/new`、`posts/:id/edit`、`messages`、`settings` |
| `*` | 404 | 前台与后台各有一个 |

- 前台页面放在 `SiteLayout`（导航 + 页脚 + Canvas 背景）下；`/admin/*` 渲染懒加载的 `AdminApp`，内部再用一层 `<Routes>`，因此后台代码单独成包，前台访客不会下载。
- 博客详情、项目详情依赖 Markdown 渲染，也做懒加载。

---

## 4. 数据模型

```ts
type ID = string
type ISODateTime = string            // 2026-10-09T08:00:00.000Z

interface Cover { motif: CoverMotif; palette: CoverPalette }   // 代码生成的封面
type CoverMotif = 'frame' | 'book' | 'seats' | 'checklist' | 'route' | 'docs' | 'code' | 'globe' | 'waves'
type CoverPalette = 'lagoon' | 'reef' | 'kelp' | 'abyss' | 'sunlit' | 'glacier'

interface Profile {
  name: string; avatarText: string; title: string; tagline: string
  bio: string                          // 多段文本，空行分段
  interests: string[]                  // 方向
  education: Education[]; timeline: TimelineItem[]
}
interface Education { id: ID; school: string; major: string; degree: string; period: string; description: string }
interface TimelineItem { id: ID; date: string; title: string; description: string }

type SkillCategory = 'language' | 'frontend' | 'backend' | 'tools'
interface Skill { id: ID; name: string; category: SkillCategory; level: 1 | 2 | 3 | 4 | 5; icon: string; note: string; order: number }

interface Project {
  id: ID; slug: string; title: string; subtitle: string; summary: string
  highlights: string[]; tags: string[]; period: string   // YYYY-MM
  repoUrl: string; demoUrl: string; cover: Cover; featured: boolean; order: number
  content: string                       // Markdown
  createdAt: ISODateTime; updatedAt: ISODateTime
}

interface Post {
  id: ID; slug: string; title: string; summary: string; tags: string[]; cover: Cover
  date: string                          // YYYY-MM-DD
  published: boolean; content: string
  createdAt: ISODateTime; updatedAt: ISODateTime
}

interface Message { id: ID; name: string; email: string; subject: string; content: string; createdAt: ISODateTime; read: boolean }

interface Settings {
  siteTitle: string; siteDescription: string; accentColor: string   // #RRGGBB
  email: string; githubUsername: string                             // 为空则前台不显示
  socialLinks: { id: ID; label: string; url: string }[]
}
```

认证数据（不参与导出）：

```ts
interface Credentials { username: string; salt: string; passwordHash: string; updatedAt: ISODateTime }
interface SessionRecord { tokenHash: string; username: string; expiresAt: number }
```

熟练度文字：1 了解、2 入门、3 熟悉、4 熟练、5 精通。阅读时长不存储，按正文实时计算（中文 400 字/分钟，英文 200 词/分钟）。

## 5. 数据层设计（`src/api/`）

### 5.1 存储键

所有键以 `zyh-portfolio:` 为前缀：`profile`、`skills`、`projects`、`posts`、`messages`、`settings`、`meta`（版本与种子信息）、`credentials`、`sessions`、`login-guard`、`token`（客户端持有的 token）。

### 5.2 接口

所有方法返回 Promise，返回值是深拷贝，与真实 HTTP 接口用法一致：

```ts
api.profile.get() / update(input)
api.skills.list() / create(input) / update(id, input) / remove(id) / move(id, 'up' | 'down')
api.projects.list() / get(id) / getBySlug(slug) / create / update / remove
api.posts.list({ includeDrafts }) / get(id) / getBySlug(slug, opts) / create / update / remove
api.messages.list() / create(input) / setRead(id, read) / markAllRead() / remove(id) / clear()
api.settings.get() / update(input)
api.auth.login(username, password) / logout() / currentSession() / changePassword(current, next)
api.backup.exportAll() / exportPublishable() / importAll(json) / resetToDefaults()
api.system.status()
```

- 写操作（除了访客留言 `messages.create`）都先校验 token，相当于后端鉴权；入参用 zod 校验；slug 冲突返回 `CONFLICT`。
- 错误统一抛出 `ApiError(code, message)`，`code` ∈ `VALIDATION | NOT_FOUND | CONFLICT | UNAUTHORIZED | LOCKED | STORAGE`。
- 以后换真实后端：保持 `api` 对象签名不变，把各模块内部的 `readCollection/writeCollection` 换成 `fetch` 即可，页面代码无需修改。

### 5.3 初始化与内容种子同步

默认内容（种子）由 `src/data/seed.ts` 汇总，计算一个内容哈希 `seedHash`：

1. 第一次访问（没有 `meta`）：写入全部种子，记录 `seedHash` 与已写入的种子 id。
2. 之后若 `seedHash` 变化（例如新增了 Markdown 文件并重新部署）：
   - 本地数据**没被后台改过**（`meta.dirty = false`，普通访客的情况）：直接用新种子替换内容，留言和账号保留；
   - 本地数据**被后台改过**：保留本地修改，只追加「从未见过」的新种子条目（按 id），已删除的条目不会复活。
3. 某个集合数据损坏（JSON 解析失败或 schema 不通过）时，只重置这个集合。

这样既满足「新增 MD 文件后博客列表自动更新」，又不会覆盖站长在后台的修改。

### 5.4 发布后台修改的内容

GitHub Pages 没有服务端，后台修改只保存在当前浏览器。要让所有访客看到，可在「站点设置 → 导出发布内容」得到 JSON（不含留言和账号），保存为 `src/data/published-content.json` 后提交，重新部署时它会作为新的默认内容（仓库里新增的 Markdown 仍会被追加）。

### 5.5 认证流程

```
登录 → 读取锁定状态（5 次失败锁 30 秒）
     → SHA-256(salt + ":" + 密码) 与存储的 passwordHash 比对
     → 生成 32 字节随机 token；服务端只存 SHA-256(token) 和过期时间（24h）
     → token 写入 localStorage
路由守卫 RequireAuth → api.auth.currentSession() 校验 token → 未通过跳转 /admin/login（在路由 state 中记录来源页）
接口写操作 → 同样校验 token → 失败抛 UNAUTHORIZED → 后台捕获后跳转登录页
```

- 仓库里只保存默认密码的盐和哈希，不保存明文；修改密码时重新生成随机盐。
- `crypto.subtle` 只在安全上下文（HTTPS / localhost）可用，非安全上下文（如手机通过局域网 IP 访问开发服务器）退回纯 JS 的 SHA-256 实现，两者结果一致并有测试覆盖。

---

## 6. 关键技术点

### 6.1 GitHub Pages 深链接（spa-github-pages 方案）

GitHub Pages 只认真实文件，刷新 `/portfolio/blog/xxx` 会返回 404。处理方式：

1. `public/404.html` 中的脚本把路径改写成查询参数：`/portfolio/?/blog/xxx`，然后跳转。
2. `index.html` 头部脚本发现 `?/` 后，用 `history.replaceState` 还原成 `/portfolio/blog/xxx`，React Router 正常渲染。
3. 404.html 需要知道保留几段路径（`/` 为 0，`/portfolio/` 为 1）。`vite.config.ts` 中的小插件在构建结束后根据 `BASE_PATH` 替换占位符 `__PATH_SEGMENTS_TO_KEEP__`。

### 6.2 子路径（BASE_PATH）

- `vite.config.ts`：`base = normalize(process.env.BASE_PATH ?? '/')`，保证首尾都有 `/`。
- 路由：`<BrowserRouter basename={import.meta.env.BASE_URL}>`；站内链接一律用 `<Link>`（Markdown 内的站内链接也转换成 `<Link>`），不手写带前缀的路径。
- CI 中自动判断：仓库名以 `.github.io` 结尾用 `/`，否则用 `/<仓库名>/`。

### 6.3 Canvas 深海背景

- 两类粒子：气泡（描边圆 + 高光，上浮并左右摆动）与浮游光点（预渲染的发光贴图，闪烁）。
- 数量按屏幕宽度分级（桌面 / 平板 / 手机），devicePixelRatio 最多取 2；用 `requestAnimationFrame` + 时间差驱动，帧率无关。
- `prefers-reduced-motion: reduce` 时只绘制一帧静态画面；`visibilitychange` 隐藏时暂停；窗口尺寸变化节流重建。

### 6.4 Markdown、目录与代码高亮

- 渲染：`react-markdown` + `remark-gfm` + `rehype-slug` + 自写 `rehypeHighlight`（lowlight 只注册 ts/js/json/bash/css/html/python/yaml/markdown/diff 等语言）。
- 目录：用 `remark-parse` 解析出 mdast，按文档顺序对**所有**标题用 `github-slugger` 生成 id（与 rehype-slug 的去重计数一致），再筛选 h2/h3；测试中校验每个目录 id 都能在渲染结果里找到。
- 组件替换：`a`（站内链接转 `<Link>`，外链新窗口）、`pre`（语言标签 + 复制按钮）、`table`（外包横向滚动容器，避免手机横向溢出）。

### 6.5 强调色运行时切换

Tailwind v4 的主题色是 CSS 变量（`--color-accent`）。站点数据加载后把设置里的颜色写到 `<html>` 的行内样式；同时按 WCAG 相对亮度计算按钮文字应使用深色还是浅色（`--color-accent-ink`），后台设置页实时显示对比度。

### 6.6 简历打印

`@media print` + Tailwind `print:` 变体：隐藏导航、背景、按钮；白底黑字；`@page { size: A4; margin: 14mm }`；项目块 `break-inside: avoid`。

### 6.7 其他

- **数据预加载**：`main.tsx` 先 `await loadSiteData()` 再渲染，首屏没有闪烁；数据变化通过事件总线推送到 `SiteDataProvider`，后台修改后前台即时更新，另一个标签页通过 `storage` 事件同步。
- **安全**：react-markdown 不渲染原始 HTML 且过滤 `javascript:` 链接；用户填写的 URL 用 zod 限定 http(s)；导入备份先完整校验再写入。
- **未保存提醒**：编辑页有修改时注册 `beforeunload`。

---

## 7. 测试策略

| 类型 | 范围 |
|---|---|
| 单元测试 | SHA-256、schema 校验、目录提取、阅读时长、frontmatter 解析、颜色对比度 |
| API 测试 | 初始化与种子同步、各集合增删改查、slug 冲突、鉴权、登录锁定、改密码、导入导出、恢复默认 |
| 组件测试 | Markdown 渲染与 TOC 一致性、联系表单校验与提交、博客筛选、路由守卫与登录流程 |
| 冒烟测试 | `scripts/smoke.mjs`：1440 / 768 / 375 宽度下打开前台与后台主要页面，检查控制台报错与横向滚动；模拟 GitHub Pages 的 404 行为验证深链接 |

## 8. 部署流程

1. 推送到 `main` 分支 → GitHub Actions：Node 22 → `npm ci` → 计算 `BASE_PATH` → `npm run build` → `upload-pages-artifact` → `deploy-pages`。
2. 首次需在仓库 Settings → Pages → Source 选择 **GitHub Actions**。
3. 本地验证：`BASE_PATH=/portfolio/ npm run build && npm run preview`，访问 `http://localhost:4174/portfolio/`。
