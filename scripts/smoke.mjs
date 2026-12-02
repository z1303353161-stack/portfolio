#!/usr/bin/env node
/**
 * 冒烟测试：用 puppeteer-core + 系统 Chrome（headless，不会弹出窗口）在 1440 / 768 / 375 三种宽度下
 * 打开前台与后台（登录后）的主要页面，检查：
 *   1. 控制台没有报错（console.error、未捕获异常、资源加载失败）；
 *   2. 页面没有横向滚动。
 * 另外模拟 GitHub Pages「找不到文件就返回 404.html」的行为，验证直接打开 / 刷新深链接可用，
 * 并走一遍「前台留言 → 后台查看」的流程。
 *
 * 用法（需要先 npm run build）：
 *   npm run smoke                                   # vite preview + GitHub Pages 模拟，两种服务器都测
 *   BASE_PATH=/portfolio/ npm run build && BASE_PATH=/portfolio/ npm run smoke
 *   node scripts/smoke.mjs --server=preview         # 只用 vite preview
 *   node scripts/smoke.mjs --server=pages           # 只用 GitHub Pages 模拟服务器
 *   node scripts/smoke.mjs --url=http://localhost:5174   # 检查已在运行的开发服务器
 *   node scripts/smoke.mjs --only=front --widths=375     # 只测前台、只测 375 宽度
 *   node scripts/smoke.mjs --screenshots            # 保存截图到 smoke-screenshots/
 *   node scripts/smoke.mjs --a11y=false             # 跳过 axe 无障碍检查
 *
 * 环境变量：BASE_PATH（与构建时一致，默认 /）、CHROME_PATH（默认 macOS 系统 Chrome）。
 * 只占用 4174 端口，结束后关闭服务器和浏览器。
 */
import { createReadStream } from 'node:fs'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const PORT = 4174
const CHROME =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = 'true'] = arg.replace(/^--/, '').split('=')
    return [key, value]
  }),
)

function normalizeBase(raw) {
  const trimmed = (raw ?? '').trim().replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}/` : '/'
}

const BASE = normalizeBase(process.env.BASE_PATH)
const WIDTHS = (args.widths ?? '1440,768,375').split(',').map(Number)
const ONLY = args.only ?? 'all'
const SCREENSHOTS = args.screenshots === 'true'
const SHOT_DIR = path.join(ROOT, 'smoke-screenshots')
const A11Y = args.a11y !== 'false'
const AXE_SOURCE = path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js')

/** 无障碍检查覆盖的页面（axe-core，WCAG 2.1 A / AA 规则） */
const A11Y_FRONT_ROUTES = [
  '',
  'projects',
  'projects/picpick',
  'blog',
  'blog/prd-tech-design-agents-md',
  'resume',
  'this-page-does-not-exist',
]
const A11Y_ADMIN_ROUTES = [
  'admin',
  'admin/profile',
  'admin/skills',
  'admin/projects',
  'admin/posts/post-prd-tech-design-agents-md/edit',
  'admin/messages',
  'admin/settings',
]

const FRONT_ROUTES = [
  '',
  'projects',
  'projects?tag=Electron',
  'projects/picpick',
  'projects/seaseat',
  'blog',
  'blog?q=GitHub',
  'blog/prd-tech-design-agents-md',
  'blog/mv3-cross-origin-image-to-png',
  'resume',
  'this-page-does-not-exist',
]

const ADMIN_ROUTES = [
  'admin',
  'admin/profile',
  'admin/skills',
  'admin/projects',
  'admin/projects/new',
  'admin/projects/project-picpick/edit',
  'admin/posts',
  'admin/posts/new',
  'admin/posts/post-prd-tech-design-agents-md/edit',
  'admin/messages',
  'admin/settings',
]

/* ---------------- 服务器 ---------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

/** 模拟 GitHub Pages：只认真实文件，找不到时返回 404.html（状态码 404） */
async function startPagesServer() {
  const notFound = await readFile(path.join(DIST, '404.html'))
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://localhost:${PORT}`)
    let pathname = decodeURIComponent(url.pathname)
    if (BASE !== '/' && pathname === BASE.slice(0, -1)) {
      res.writeHead(301, { Location: BASE + url.search })
      res.end()
      return
    }
    if (!pathname.startsWith(BASE)) {
      res.writeHead(404, { 'Content-Type': MIME['.html'] })
      res.end(notFound)
      return
    }
    let file = path.join(DIST, pathname.slice(BASE.length))
    if (!file.startsWith(DIST)) {
      res.writeHead(403)
      res.end()
      return
    }
    try {
      let info = await stat(file)
      if (info.isDirectory()) {
        file = path.join(file, 'index.html')
        info = await stat(file)
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' })
      createReadStream(file).pipe(res)
    } catch {
      res.writeHead(404, { 'Content-Type': MIME['.html'] })
      res.end(notFound)
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(PORT, '127.0.0.1', resolve)
  })
  return { url: `http://localhost:${PORT}`, close: () => new Promise((r) => server.close(r)) }
}

async function startPreviewServer() {
  const { preview } = await import('vite')
  const server = await preview({
    root: ROOT,
    logLevel: 'warn',
    preview: { port: PORT, strictPort: true, host: '127.0.0.1' },
  })
  return { url: `http://localhost:${PORT}`, close: () => server.close() }
}

/* ---------------- 检查 ---------------- */

const failures = []
let checks = 0

function record(label, problems) {
  checks += 1
  const status = problems.length === 0 ? 'OK  ' : 'FAIL'
  console.log(`  ${status} ${label}`)
  for (const problem of problems) console.log(`       - ${problem}`)
  if (problems.length > 0) failures.push({ label, problems })
}

/** 打开页面并收集错误；mode === 'pages' 时，深链接第一次请求的 404 是预期行为 */
async function visit(page, url, mode) {
  const problems = []
  const expected404 = new Set()
  const onConsole = (msg) => {
    if (msg.type() !== 'error') return
    const where = msg.location()?.url ?? ''
    if (mode === 'pages' && /status of 404/.test(msg.text()) && expected404.has(where)) return
    // headless Chrome 没有注册邮件客户端，打开 mailto 链接会报这个错，属于预期
    if (/Failed to launch 'mailto:/.test(msg.text())) return
    problems.push(`console.error: ${msg.text()}${where ? ` (${where})` : ''}`)
  }
  const onPageError = (error) => problems.push(`页面异常: ${error.message}`)
  const onResponse = (response) => {
    const status = response.status()
    if (status < 400) return
    const isDocument = response.request().resourceType() === 'document'
    if (mode === 'pages' && isDocument && status === 404) {
      expected404.add(response.url())
      return
    }
    problems.push(`HTTP ${status}: ${response.url()}`)
  }
  const onRequestFailed = (request) => {
    if (request.url().startsWith('mailto:')) return
    const reason = request.failure()?.errorText ?? ''
    if (reason === 'net::ERR_ABORTED' && request.resourceType() === 'document') return
    problems.push(`请求失败: ${request.url()} ${reason}`)
  }

  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  page.on('response', onResponse)
  page.on('requestfailed', onRequestFailed)
  try {
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 30_000 })
    await page.waitForSelector('main h1, [data-admin-ready] h1', { timeout: 10_000 })
    await new Promise((resolve) => setTimeout(resolve, 250))
  } catch (error) {
    problems.push(`加载失败: ${error.message}`)
  } finally {
    page.off('console', onConsole)
    page.off('pageerror', onPageError)
    page.off('response', onResponse)
    page.off('requestfailed', onRequestFailed)
  }
  return problems
}

/** 横向滚动检查：返回超出视口、且没有被祖先元素裁剪的元素，便于定位问题 */
async function horizontalOverflow(page) {
  return page.evaluate(() => {
    const root = document.documentElement
    if (root.scrollWidth <= root.clientWidth + 1) return null
    const clipped = (el) => {
      for (
        let parent = el.parentElement;
        parent && parent !== document.body;
        parent = parent.parentElement
      ) {
        if (['hidden', 'clip', 'auto', 'scroll'].includes(getComputedStyle(parent).overflowX))
          return true
      }
      return false
    }
    const offenders = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.right > root.clientWidth + 1 && rect.width > 0 && !clipped(el)) {
        const cls = (el.getAttribute('class') ?? '').split(' ').slice(0, 4).join('.')
        offenders.push(
          `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} → right=${Math.round(rect.right)}`,
        )
        if (offenders.length >= 5) break
      }
    }
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, offenders }
  })
}

async function checkRoute(page, baseUrl, route, width, mode) {
  const url = `${baseUrl}${BASE}${route}`
  const problems = await visit(page, url, mode)
  const overflow = await horizontalOverflow(page)
  if (overflow) {
    problems.push(
      `出现横向滚动：scrollWidth=${overflow.scrollWidth} > clientWidth=${overflow.clientWidth}；${overflow.offenders.join('，')}`,
    )
  }
  if (SCREENSHOTS) {
    const name = `${mode}-${width}-${route.replace(/[/?=]/g, '_') || 'home'}.png`
    await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: true })
  }
  record(`[${mode}] ${width}px /${route}`, problems)
}

async function login(page, baseUrl, mode) {
  const problems = await visit(page, `${baseUrl}${BASE}admin/login`, mode)
  try {
    await page.type('input[name="username"]', 'admin')
    await page.type('input[name="password"]', 'Ocean@2026')
    await Promise.all([
      page.waitForSelector('[data-admin-ready] h1', { timeout: 10_000 }),
      page.click('button[type="submit"]'),
    ])
    const pathname = await page.evaluate(() => window.location.pathname)
    if (pathname !== `${BASE}admin`)
      problems.push(`登录后应跳转到 ${BASE}admin，实际为 ${pathname}`)
  } catch (error) {
    problems.push(`登录失败: ${error.message}`)
  }
  record(`[${mode}] 登录后台 admin / Ocean@2026`, problems)
}

/** 流程：前台提交留言 → 后台留言列表能看到 */
async function contactFlow(page, baseUrl, mode) {
  const problems = await visit(page, `${baseUrl}${BASE}#contact`, mode)
  const form = 'form[aria-label="留言表单"]'
  // 用 DOM 的 click() 提交，避免页面平滑滚动时按坐标点击落空
  const submit = () => page.$eval(`${form} button[type="submit"]`, (button) => button.click())
  try {
    await page.waitForSelector(form)
    // 先提交空表单，应出现 3 个字段的校验错误
    await submit()
    await page.waitForFunction(
      (selector) => document.querySelectorAll(`${selector} [aria-invalid="true"]`).length >= 3,
      { timeout: 3000 },
      form,
    )
    await page.type(`${form} input[autocomplete="name"]`, '冒烟测试')
    await page.type(`${form} input[type="email"]`, 'smoke@example.com')
    await page.type(`${form} textarea`, '这是一条来自冒烟测试脚本的留言。')
    await submit()
    await page.waitForFunction(() => document.body.innerText.includes('留言已提交'), {
      timeout: 5000,
    })
  } catch (error) {
    // 失败时附上表单当前状态，方便定位
    const detail = await page
      .evaluate((selector) => {
        const element = document.querySelector(selector)
        const invalid = [...document.querySelectorAll('[aria-invalid="true"]')].map((el) =>
          el.outerHTML.slice(0, 120),
        )
        return { form: element?.innerText.slice(0, 300) ?? '(表单不存在)', invalid }
      }, form)
      .catch(() => null)
    problems.push(`留言流程失败: ${error.message}；表单状态：${JSON.stringify(detail)}`)
  }
  record(`[${mode}] 前台留言表单：校验 + 提交`, problems)
}

async function messageVisibleInAdmin(page, baseUrl, mode) {
  const problems = await visit(page, `${baseUrl}${BASE}admin/messages`, mode)
  const found = await page.evaluate(() =>
    document.body.innerText.includes('来自冒烟测试脚本的留言'),
  )
  if (!found) problems.push('后台留言列表中没有找到刚提交的留言')
  record(`[${mode}] 后台「留言」能看到前台提交的留言`, problems)
}

/** 深链接：直接打开子页面（GitHub Pages 会先返回 404.html，再由脚本还原） */
async function deepLinks(page, baseUrl, mode) {
  const targets = [
    { route: 'blog/electron-reader-progress', text: 'Electron 阅读器的阅读进度保存与恢复设计' },
    { route: 'projects/bookisle?from=smoke#实现思路', text: '书屿 BookIsle' },
    { route: 'admin/posts', text: '博客管理' },
  ]
  for (const target of targets) {
    const url = `${baseUrl}${BASE}${target.route}`
    const problems = await visit(page, url, mode)
    const state = await page.evaluate(() => ({
      path: decodeURIComponent(
        window.location.pathname + window.location.search + window.location.hash,
      ),
      h1: document.querySelector('h1')?.textContent ?? '',
    }))
    const expected = decodeURIComponent(`${BASE}${target.route}`)
    if (state.path !== expected) problems.push(`地址应还原为 ${expected}，实际为 ${state.path}`)
    if (!state.h1.includes(target.text))
      problems.push(`页面标题应包含「${target.text}」，实际为「${state.h1}」`)
    record(`[${mode}] 深链接刷新 /${target.route}`, problems)
  }
}

/** 用 axe-core 检查无障碍问题，严重（serious / critical）的问题计为失败 */
async function a11yAudit(page, baseUrl, mode, width) {
  const routes = [
    ...(ONLY !== 'admin' ? A11Y_FRONT_ROUTES : []),
    ...(ONLY !== 'front' ? A11Y_ADMIN_ROUTES : []),
  ]
  for (const route of routes) {
    const problems = await visit(page, `${baseUrl}${BASE}${route}`, mode)
    try {
      await page.addScriptTag({ path: AXE_SOURCE })
      const violations = await page.evaluate(async () => {
        const result = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          resultTypes: ['violations'],
        })
        return result.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => ({
            id: v.id,
            impact: v.impact,
            help: v.help,
            nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
          }))
      })
      for (const v of violations) {
        problems.push(`[${v.impact}] ${v.id}：${v.help}；例如 ${v.nodes.join('，')}`)
      }
    } catch (error) {
      problems.push(`无障碍检查失败: ${error.message}`)
    }
    record(`[${mode}] ${width}px 无障碍（axe · WCAG 2.1 AA） /${route}`, problems)
  }
}

/** 键盘与动效：跳转链接、移动端菜单、减少动态效果 */
async function interactionChecks(page, baseUrl, mode) {
  // 1. 键盘：第一次按 Tab 聚焦「跳到主要内容」，回车后焦点进入主内容区
  {
    await page.setViewport({ width: 1440, height: 900 })
    const problems = await visit(page, `${baseUrl}${BASE}`, mode)
    await page.keyboard.press('Tab')
    const first = await page.evaluate(() => document.activeElement?.textContent?.trim())
    if (first !== '跳到主要内容')
      problems.push(`第一次 Tab 应聚焦「跳到主要内容」，实际为「${first}」`)
    await page.keyboard.press('Enter')
    await page
      .waitForFunction(() => document.activeElement?.id === 'main', { timeout: 3000 })
      .catch(() => {
        problems.push('按回车后焦点没有进入主内容区')
      })
    record(`[${mode}] 键盘：跳到主要内容`, problems)
  }

  // 2. 移动端汉堡菜单：打开后显示导航，Esc 关闭
  {
    await page.setViewport({ width: 375, height: 800 })
    const problems = await visit(page, `${baseUrl}${BASE}`, mode)
    try {
      await page.click('button[aria-controls="mobile-menu"]')
      await page.waitForSelector('#mobile-menu a', { visible: true, timeout: 3000 })
      const expanded = await page.$eval('button[aria-controls="mobile-menu"]', (b) =>
        b.getAttribute('aria-expanded'),
      )
      if (expanded !== 'true') problems.push('打开菜单后 aria-expanded 应为 true')
      await page.keyboard.press('Escape')
      await page.waitForSelector('#mobile-menu', { hidden: true, timeout: 3000 })
    } catch (error) {
      problems.push(`移动端菜单异常: ${error.message}`)
    }
    record(`[${mode}] 375px 移动端菜单：打开 / Esc 关闭`, problems)
  }

  // 3. 简历打印样式：白底黑字，隐藏导航、页脚、背景和按钮
  {
    await page.setViewport({ width: 1440, height: 900 })
    const problems = await visit(page, `${baseUrl}${BASE}resume`, mode)
    await page.emulateMediaType('print')
    const state = await page.evaluate(() => ({
      header: getComputedStyle(document.querySelector('header')).display,
      footer: getComputedStyle(document.querySelector('footer')).display,
      canvas: getComputedStyle(document.querySelector('canvas')).display,
      printButton: [...document.querySelectorAll('button')].some(
        (b) =>
          b.textContent.includes('打印') &&
          getComputedStyle(b).display !== 'none' &&
          b.offsetParent !== null,
      ),
      background: getComputedStyle(document.body).backgroundColor,
      htmlImage: getComputedStyle(document.documentElement).backgroundImage,
    }))
    await page.emulateMediaType(null)
    if (state.header !== 'none' || state.footer !== 'none' || state.canvas !== 'none') {
      problems.push(`打印时导航 / 页脚 / 背景应隐藏：${JSON.stringify(state)}`)
    }
    if (state.printButton) problems.push('打印时不应显示「打印」按钮')
    if (state.htmlImage !== 'none' || !/255, 255, 255/.test(state.background)) {
      problems.push(`打印时应为白色背景：${state.background} / ${state.htmlImage}`)
    }
    record(`[${mode}] 简历打印样式：白底、隐藏导航与背景`, problems)
  }

  // 4. 减少动态效果：声呐波纹隐藏、波浪停止
  {
    await page.setViewport({ width: 1440, height: 900 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    const problems = await visit(page, `${baseUrl}${BASE}`, mode)
    const state = await page.evaluate(() => ({
      sonar: [...document.querySelectorAll('.animate-sonar')].map(
        (el) => getComputedStyle(el).display,
      ),
      waves: [...document.querySelectorAll('[class*="animate-tide"]')].map(
        (el) => getComputedStyle(el).animationName,
      ),
    }))
    if (state.sonar.some((display) => display !== 'none'))
      problems.push('减少动态效果时声呐波纹应隐藏')
    if (state.waves.some((name) => name !== 'none')) problems.push('减少动态效果时波浪应停止')
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    record(`[${mode}] 减少动态效果：动画停止`, problems)
  }
}

async function runSuite(browser, baseUrl, mode) {
  console.log(
    `\n▶ ${mode === 'pages' ? 'GitHub Pages 模拟服务器' : mode === 'preview' ? 'vite preview' : baseUrl}（BASE_PATH=${BASE}）`,
  )
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  try {
    for (const width of WIDTHS) {
      await page.setViewport({ width, height: 900 })
      if (ONLY !== 'admin') {
        for (const route of FRONT_ROUTES) await checkRoute(page, baseUrl, route, width, mode)
      }
      if (ONLY !== 'front') {
        if (width === WIDTHS[0]) await login(page, baseUrl, mode)
        for (const route of ADMIN_ROUTES) await checkRoute(page, baseUrl, route, width, mode)
      }
    }
    if (A11Y) {
      for (const width of [WIDTHS[0], WIDTHS.at(-1)].filter((w, i, all) => all.indexOf(w) === i)) {
        await page.setViewport({ width, height: 900 })
        await a11yAudit(page, baseUrl, mode, width)
      }
    }
    if (ONLY !== 'admin') await interactionChecks(page, baseUrl, mode)
    if (ONLY === 'all') {
      await page.setViewport({ width: 1440, height: 900 })
      await contactFlow(page, baseUrl, mode)
      await messageVisibleInAdmin(page, baseUrl, mode)
      await deepLinks(page, baseUrl, mode)
    }
  } finally {
    await context.close()
  }
}

async function main() {
  if (SCREENSHOTS) await mkdir(SHOT_DIR, { recursive: true })
  if (!args.url) {
    try {
      await stat(path.join(DIST, 'index.html'))
    } catch {
      console.error('没有找到 dist/，请先执行 npm run build')
      process.exit(1)
    }
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions'],
  })
  const servers = []
  const cleanup = async () => {
    await browser.close().catch(() => {})
    for (const server of servers) await server.close().catch(() => {})
  }
  process.on('SIGINT', async () => {
    await cleanup()
    process.exit(130)
  })

  const started = Date.now()
  try {
    if (args.url) {
      await runSuite(browser, args.url.replace(/\/$/, ''), 'url')
    } else {
      const modes = args.server ? [args.server] : ['preview', 'pages']
      for (const mode of modes) {
        const server = mode === 'pages' ? await startPagesServer() : await startPreviewServer()
        servers.push(server)
        try {
          await runSuite(browser, server.url, mode)
        } finally {
          await server.close()
          servers.pop()
        }
      }
    }
  } finally {
    await cleanup()
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  console.log(`\n共 ${checks} 项检查，失败 ${failures.length} 项，用时 ${seconds}s`)
  if (failures.length > 0) process.exit(1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
