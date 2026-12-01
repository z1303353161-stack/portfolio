# AGENTS.md

给参与本项目开发的 AI 编程助手（以及人类协作者）的工作说明。开始任何改动前请先读 `PRD.md` 和 `TECH_DESIGN.md`。

## 1. 项目概述

- 赵颖涵的个人作品集网站：前台展示（首页、项目、博客、联系、简历）+ `/admin` 后台管理。
- 技术栈：React 19 + TypeScript 6 + Vite 8 + Tailwind CSS v4 + React Router 8（声明式 `BrowserRouter`）+ react-markdown + zod。
- 部署目标：GitHub Pages（纯静态），数据层当前用 localStorage 模拟后端。
- 主题：深海（深蓝渐变背景、海水青强调色、少量珊瑚色点缀）。

## 2. 常用命令

| 命令 | 作用 |
|---|---|
| `npm install` | 安装依赖（项目根 `.npmrc` 已指向 npmmirror） |
| `npm run dev` | 开发服务器，固定端口 **5174** |
| `npm run build` | 类型检查 + 生产构建（`BASE_PATH=/portfolio/` 可构建子路径版本） |
| `npm run preview` | 预览构建产物，固定端口 **4174** |
| `npm run test` | Vitest 单元 / 组件测试 |
| `npm run typecheck` | `tsc -b` 类型检查 |
| `npm run lint` | ESLint |
| `npm run format` | Prettier 格式化 |
| `npm run smoke` | 冒烟测试（需先 build；用系统 Chrome headless） |

## 3. 开发规范

1. **数据只经过 `src/api/`**：页面和组件不要直接读写 localStorage；新增数据需求先在 `src/types/` 加类型、在 `src/lib/schemas.ts` 加 schema，再在 `src/api/` 加方法。
2. **类型前后台共用**：`src/types/` 是唯一的数据类型来源，不要在页面里重复定义。
3. **校验用 zod**：表单、接口入参、备份导入共用 `src/lib/schemas.ts` 中的 schema；错误文案用中文、说清楚怎么改。
4. **后台隔离**：后台代码放在 `src/admin/`，只通过懒加载的 `AdminApp` 进入；不要在前台组件里 import 后台模块。
5. **删除必须二次确认**：使用 `useConfirm()`；操作结果用 `useToast()` 反馈。
6. **站内链接用 `<Link>`**：不要手写带 `BASE_PATH` 前缀的路径；静态资源用 `import.meta.env.BASE_URL` 拼接。
7. **不引入重型 UI 库**、CSS-in-JS 或外部 CDN / 网络字体；新增依赖前先确认体积与必要性。
8. **个人信息真实**：只使用 `src/data/` 中已有的信息，不要编造学号、电话、成绩、获奖、实习经历等；默认邮箱与 GitHub 用户名在 `src/data/site.config.ts` 中集中配置。
9. **安全**：不保存明文密码；Markdown 不开启原始 HTML；用户输入的 URL 只允许 http(s)。

## 4. 测试要求

- 新增或修改 `src/api/`、`src/lib/` 的逻辑必须补充 / 更新 Vitest 测试。
- 交付前必须全部通过：`npm run typecheck`、`npm run lint`、`npm run test`、`npm run build`、`npm run smoke`。
- 涉及部署的改动还要验证子路径：`BASE_PATH=/portfolio/ npm run build && BASE_PATH=/portfolio/ npm run smoke`。
- 浏览器测试一律 headless；只使用端口 5174（dev）和 4174（preview / smoke），结束后关闭进程。

## 5. 代码风格

- Prettier：2 空格缩进、单引号、无分号、行宽 100。
- 组件用函数组件 + Hooks，文件名 PascalCase（`ProjectCard.tsx`），hooks 以 `use` 开头，工具函数 camelCase。
- 代码标识符用英文；界面文案和文档用简体中文；关键逻辑写中文注释，解释「为什么」而不是复述代码。
- 样式优先 Tailwind 原子类；可复用的视觉规则（Markdown 正文、打印样式、主题变量）写在 `src/index.css`。
- 遵守 `eslint-plugin-react-hooks` 推荐规则：不在 effect 中同步 setState，不在渲染期间读写 ref。

## 6. 注意事项

- 首次访问会把默认内容写入 localStorage；修改 `src/data/` 或 `src/content/` 后，普通访客会自动拿到新内容，而在后台改过数据的浏览器只会追加新条目（见 TECH_DESIGN 5.3）。
- localStorage 键统一前缀 `zyh-portfolio:`，结构变化时提升 `SCHEMA_VERSION` 并处理迁移。
- 深链接刷新依赖 `public/404.html` + `index.html` 中的还原脚本，修改路由或 `base` 时两边都要检查。
- 动效必须尊重 `prefers-reduced-motion`；375px 宽度不能出现横向滚动；对比度保持 AA。
- 不要提交 `node_modules/`、`dist/`、冒烟测试截图；不要添加远程仓库或自动部署之外的发布步骤。
