# 赵颖涵的作品集

大连海事大学计算机科学与技术（拔尖实验班）2023 级本科生赵颖涵的个人作品集网站：前台展示个人信息、技能、AI 编程实训中的 5 个项目和 4 篇技术笔记，后台（`/admin`）可以维护全部内容。深海主题，纯静态部署在 GitHub Pages。

> 本项目是「AI 编程实训 · 能力考核节点 4」的作业，按照「需求研究 → PRD → TECH_DESIGN → AGENTS.md → 开发 → 部署上线」的流程完成。文档见 [PRD.md](./PRD.md)、[TECH_DESIGN.md](./TECH_DESIGN.md)、[AGENTS.md](./AGENTS.md)，演示脚本见 [DEMO.md](./DEMO.md)。

## 功能

**前台**

- 首页：姓氏生成的「舷窗」SVG 头像、姓名、身份、一句话介绍、行动按钮（看项目 / 查看简历 / 联系我）；Canvas 深海背景（上浮气泡 + 浮游光点），底部柔和波浪
- 关于（简介、方向、教育背景、学习时间线）、技能（四个分类，图标 + 名称 + 五级熟练度）
- 项目：卡片列表 + 技术标签筛选，详情页（代码生成的封面、主要功能、Markdown 详情、仓库 / 演示链接）
- 博客：标签筛选 + 关键词搜索；详情页 Markdown 渲染、代码高亮与复制、自动目录（滚动高亮）、上一篇 / 下一篇
- 联系：邮箱一键复制、社交链接、留言表单（zod 校验，提交后生成 mailto 邮件并保存留言）
- 简历：由个人数据自动排版，打印样式为白底黑字，可「打印 / 另存为 PDF」
- 吸顶毛玻璃导航（移动端汉堡菜单）、页脚、平滑滚动、404 页；响应式（单列 / 两列 / 三列），375px 无横向滚动，尊重「减少动态效果」

**后台 `/admin`**（默认账号 `admin` / `Ocean@2026`）

- 登录：密码加盐后 SHA-256 比对（仓库中不保存明文），token 存 localStorage，连续输错 5 次锁定 30 秒，24 小时过期
- 路由守卫：未登录访问后台页面跳转登录页，登录后回到原页面
- 仪表盘、个人信息、技能（弹窗编辑、排序）、项目、博客（Markdown 编辑器：工具栏、快捷键、实时预览）、留言、站点设置
- 站点设置：站点标题、强调色（实时显示对比度）、邮箱 / GitHub / 其他社交链接、修改密码、导入 / 导出 JSON 备份、导出发布内容、恢复默认数据
- 所有删除二次确认；表单统一用 zod 校验并就地提示；未保存离开时提醒

## 技术栈

React 19 · TypeScript 6 · Vite 8 · Tailwind CSS v4 · React Router 8（`BrowserRouter`）· react-markdown + remark-gfm + rehype-slug + lowlight · zod 4 · lucide-react / simple-icons · Vitest + Testing Library · puppeteer-core + axe-core · ESLint 10 + Prettier · GitHub Actions + GitHub Pages

所有依赖本地打包，运行时不请求任何外部 CDN、网络字体或外部图片。

## 快速开始

需要 Node.js 22.22 及以上（本地开发用 Node 24 测试通过）。项目根目录的 `.npmrc` 已把 npm 源指向 npmmirror。

```bash
npm install
npm run dev          # 开发服务器 http://localhost:5174
```

打开 <http://localhost:5174/admin> 进入后台，使用默认账号 `admin` / `Ocean@2026` 登录。

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | 开发服务器（端口 5174） |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/` |
| `npm run preview` | 预览构建结果（端口 4174） |
| `npm run test` | Vitest 单元 / 组件测试 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run lint` | ESLint（含 react-hooks、jsx-a11y） |
| `npm run format` | Prettier 格式化 |
| `npm run smoke` | 冒烟测试（需先 build，使用系统 Chrome headless） |

子路径构建与预览（模拟部署到 `https://<用户名>.github.io/portfolio/`）：

```bash
BASE_PATH=/portfolio/ npm run build && BASE_PATH=/portfolio/ npm run preview
# 打开 http://localhost:4174/portfolio/
```

## 目录结构

```
day4-portfolio/
├── .github/workflows/deploy.yml   # 推送 main 后自动部署到 GitHub Pages
├── public/                        # 404.html（深链接跳转）、favicon、.nojekyll
├── scripts/smoke.mjs              # 冒烟测试
├── src/
│   ├── api/                       # 统一接口层（localStorage 实现，可替换为真实后端）
│   ├── types/                     # 前后台共用的数据类型
│   ├── data/                      # 默认数据：site.config.ts（集中配置）、个人信息、技能、种子同步
│   ├── content/                   # 默认内容：projects/*.md、posts/*.md
│   ├── lib/                       # zod 校验、Markdown（目录 / 高亮 / frontmatter）、哈希、格式化等
│   ├── hooks/ context/            # 通用 Hooks；站点数据、toast、确认框
│   ├── components/                # 前台组件（布局、首页区块、卡片、Markdown、联系、UI）
│   ├── pages/                     # 前台页面
│   ├── admin/                     # 后台（独立布局与路由，单独打包）
│   └── test/                      # 测试初始化与工具
├── PRD.md / TECH_DESIGN.md / AGENTS.md / DEMO.md
└── vite.config.ts / eslint.config.js / tsconfig*.json
```

## 部署到 GitHub Pages

1. **修改集中配置** [`src/data/site.config.ts`](./src/data/site.config.ts)：填写 `email`（联系邮箱）和 `githubUsername`（GitHub 用户名，不是完整链接），需要的话补充 `socialLinks`。留空的项目前台不会显示。
2. 在 GitHub 新建仓库，把代码推送到 `main` 分支。
3. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**（只需设置一次）。
4. 推送后 Actions 会自动执行：Node 22 → `npm ci` → lint + 测试 → 构建 → 发布。完成后在 Actions 或 Pages 设置页看到访问地址。

部署路径自动判断：仓库名以 `.github.io` 结尾（如 `<用户名>.github.io`）时部署在根路径 `/`，否则部署在 `/<仓库名>/`。如果给项目仓库绑定了自定义域名，请把 `deploy.yml` 中计算出的 `BASE_PATH` 改为 `/`。

深链接（例如直接打开或刷新 `/portfolio/blog/xxx`）通过 `public/404.html` + `index.html` 中的还原脚本处理（spa-github-pages 方案），构建时会根据 `BASE_PATH` 自动写入需要保留的路径段数。

## 内容与数据

- **默认内容**都在仓库里：个人信息 `src/data/profile.ts`、技能 `src/data/skills.ts`、项目 `src/content/projects/*.md`、博客 `src/content/posts/*.md`（frontmatter 字段：`title`、`date`、`summary`、`tags`、`coverMotif`、`coverPalette`、`published`）。
- **新增文章**：在 `src/content/posts/` 放一个新的 `.md` 文件，重新构建即可出现在博客列表。
- **后台修改保存在浏览器 localStorage 中**。访客第一次打开网站时写入默认内容；仓库内容更新后，没有在后台改过的浏览器会自动同步，改过的浏览器保留自己的修改、只追加新条目（仪表盘会提示）。
- **让所有访客看到后台的修改**：站点设置 →「导出发布内容」，把下载的 `published-content.json` 放到 `src/data/` 后提交并重新部署。它会成为新的默认内容（不含留言和草稿）。
- **备份**：站点设置 →「导出完整备份」/「导入备份」/「恢复默认数据」。备份不包含账号密码。
- **忘记后台密码**：在浏览器开发者工具中删除 localStorage 里的 `zyh-portfolio:credentials`，即恢复默认账号。

## 测试

```bash
npm run test         # 15 个测试文件，116 个用例
npm run build && npm run smoke
BASE_PATH=/portfolio/ npm run build && BASE_PATH=/portfolio/ npm run smoke
```

- **Vitest**：API 层（初始化与种子同步、增删改查、鉴权、登录锁定与过期、修改密码、导入导出、恢复默认）、zod 校验、SHA-256 测试向量、Markdown 渲染与目录 id 一致性、XSS 防护、联系表单、博客筛选、后台路由守卫与登录、编辑器与删除确认等。
- **冒烟测试** `scripts/smoke.mjs`：分别用 `vite preview` 和「GitHub Pages 模拟服务器」（找不到文件时返回 `404.html`）启动构建产物，用系统 Chrome（headless）在 1440 / 768 / 375 宽度打开前台 11 个页面和后台 11 个页面（自动登录），检查控制台无报错、无横向滚动；并用 axe-core 做 WCAG 2.1 AA 无障碍检查，验证深链接刷新、留言流程、键盘跳转链接、移动端菜单、打印样式和「减少动态效果」。

## 已知限制

- **没有真实后端**：后台的修改只保存在当前浏览器；登录鉴权也是在前端模拟的，适合演示和个人使用，不能当作真正的权限控制（接口层已按后端的方式组织，以后可以替换）。要让所有访客看到修改，需要「导出发布内容」后重新部署。
- **留言**：静态托管无法把留言存到服务器，留言只保存在提交者自己的浏览器中；站长真正收到消息依靠表单生成的 mailto 邮件，因此部署前需要在 `site.config.ts` 中填写邮箱。
- **深链接**：GitHub Pages 上直接打开子页面时，第一次请求的 HTTP 状态码是 404（随后由脚本跳转并正常显示），对搜索引擎不太友好。
- **字体**：为了不依赖网络字体，使用系统中文字体，不同操作系统上显示略有差异。
- **体积**：首屏 JavaScript 约 170 KB（gzip），Markdown 渲染和后台按需加载。

## 致谢与许可

技术品牌图标来自 [simple-icons](https://simpleicons.org/)（CC0），界面图标来自 [lucide](https://lucide.dev/)（ISC），深链接方案参考 [spa-github-pages](https://github.com/rafgraph/spa-github-pages)（MIT）。
