---
title: 第一次把静态网站部署到 GitHub Pages
date: 2026-10-30
summary: 从仓库设置到 GitHub Actions 工作流，整理把静态网站部署到 GitHub Pages 的步骤，以及子路径下资源 404、刷新子页面 404 这两个最常见的坑。
tags: [部署, GitHub Pages, GitHub Actions, Vite]
coverMotif: globe
coverPalette: sunlit
published: true
---

GitHub Pages 可以免费托管静态网站，很适合放插件官网、个人作品集这类没有后端的项目。这篇笔记按顺序整理部署步骤和容易踩的坑。

## 先弄清网址的两种形式

| 类型 | 仓库名 | 访问地址 |
|---|---|---|
| 用户站点 | 必须是 `<用户名>.github.io` | `https://<用户名>.github.io/` |
| 项目站点 | 任意，例如 `portfolio` | `https://<用户名>.github.io/portfolio/` |

区别在于**项目站点部署在子路径下**，后面的两个坑都和它有关。

## 两种发布方式

在仓库的 **Settings → Pages → Build and deployment → Source** 里选择：

1. **Deploy from a branch**：直接发布某个分支的根目录或 `/docs` 目录，适合不需要构建的纯 HTML 页面。
2. **GitHub Actions**：在工作流里先构建，再把构建产物发布出去。用 Vite、React 这类需要打包的项目时选这个。

### 纯 HTML：从分支发布

把 `index.html` 和资源文件推到 `main` 分支，Source 选 `main` 分支的 `/ (root)`，保存后等一两分钟，页面上方会出现访问地址。

从分支发布时，GitHub 默认会用 Jekyll 处理一遍文件，**以下划线开头的文件和目录会被忽略**。如果构建产物里有这类文件，在根目录放一个空的 `.nojekyll` 文件即可。

### Vite 项目：用 GitHub Actions 构建

在仓库里添加 `.github/workflows/deploy.yml`：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          BASE_PATH: /${{ github.event.repository.name }}/
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

`permissions` 里的 `pages: write` 和 `id-token: write` 是发布到 Pages 所必需的。推送后在 Actions 页面可以看到构建和部署两个任务，完成后 `page_url` 就是网站地址。

## 坑一：子路径下资源 404，页面白屏

Vite 默认的 `base` 是 `/`，构建出的 HTML 引用 `/assets/index-xxxx.js`。部署在项目站点时，这个地址指向的是 `https://<用户名>.github.io/assets/...`，少了仓库名那一段，于是脚本 404、页面白屏。

解决办法是让 `base` 等于部署路径。为了本地和线上都方便，用环境变量控制：

```ts
// vite.config.ts
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
})
```

用了前端路由的话，路由也要知道这个前缀。Vite 会把 `base` 暴露为 `import.meta.env.BASE_URL`：

```tsx
<BrowserRouter basename={import.meta.env.BASE_URL}>
  <App />
</BrowserRouter>
```

## 坑二：刷新子页面 404

单页应用的 `/blog/hello` 这类路由只存在于前端。在站内点击跳转没问题，但直接打开或刷新这个地址时，GitHub Pages 会去找 `blog/hello` 这个文件，找不到就返回 404。

常见的两种处理：

- **改用 Hash 路由**：地址变成 `/#/blog/hello`，`#` 后面的部分不会发给服务器。最简单，但网址不太好看。
- **利用 404.html 中转**：GitHub Pages 找不到文件时会返回仓库里的 `404.html`。在里面放一段脚本，把路径编码进查询参数后跳回首页，首页再用 `history.replaceState` 把地址还原，前端路由就能正常渲染。

```js
// 404.html 中的核心逻辑（项目站点保留 1 段路径）
var segments = 1
var l = window.location
l.replace(
  l.protocol + '//' + l.host +
  l.pathname.split('/').slice(0, 1 + segments).join('/') + '/?/' +
  l.pathname.slice(1).split('/').slice(segments).join('/').replace(/&/g, '~and~') +
  (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') +
  l.hash
)
```

这个方案来自开源项目 spa-github-pages。代价是深链接的第一次请求状态码仍然是 404，对搜索引擎不太友好，个人站点一般可以接受。

## 上线后的检查清单

- [ ] Actions 里两个任务都成功，Settings → Pages 显示了访问地址
- [ ] 打开开发者工具，Network 面板里没有 404 的资源
- [ ] 直接打开并刷新一个子页面，能正常显示
- [ ] 文件名大小写一致：本地 macOS / Windows 默认不区分大小写，`Logo.png` 写成 `logo.png` 本地正常，部署后可能 404
- [ ] 更新后看不到变化时，先强制刷新排除浏览器缓存

## 小结

部署静态网站本身只是几步配置，真正容易出问题的是**路径**：资源路径要带上部署前缀，前端路由的深链接需要额外处理。把 `base` 交给环境变量、在工作流里自动计算，就能做到同一份代码既能本地预览，也能部署到任何子路径。
