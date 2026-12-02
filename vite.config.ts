/// <reference types="vitest/config" />
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * 规范化部署子路径：保证以 / 开头、以 / 结尾。
 * 例：undefined / '' / '/' → '/'；'portfolio' / '/portfolio' → '/portfolio/'
 */
export function normalizeBase(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}/` : '/'
}

/**
 * GitHub Pages 深链接支持（spa-github-pages 方案）：
 * public/404.html 需要知道部署路径有几段（'/' 为 0，'/portfolio/' 为 1），
 * 构建结束后把占位符替换成真实段数，这样同一份 404.html 适配任意 BASE_PATH。
 */
function githubPages404(base: string): Plugin {
  let outDir = 'dist'
  return {
    name: 'github-pages-404',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const file = path.join(outDir, '404.html')
      const segments = base.split('/').filter(Boolean).length
      const html = await readFile(file, 'utf8').catch(() => null)
      if (html === null) return // 没有 404.html（例如只构建前台调试）时跳过
      await writeFile(file, html.replaceAll('__PATH_SEGMENTS_TO_KEEP__', String(segments)))
    },
  }
}

const base = normalizeBase(process.env.BASE_PATH)

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), githubPages404(base)],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    strictPort: true,
  },
  // 详情页和后台是懒加载的，提前预构建它们的依赖，开发时第一次打开不会触发依赖重新优化
  optimizeDeps: {
    include: [
      'react-markdown',
      'remark-gfm',
      'remark-parse',
      'rehype-slug',
      'unified',
      'lowlight',
      'github-slugger',
      'hast-util-to-string',
      'mdast-util-to-string',
      'unist-util-visit',
      'highlight.js/lib/languages/*',
    ],
  },
  preview: {
    port: 4174,
    strictPort: true,
  },
  build: {
    rolldownOptions: {
      output: {
        // 把几乎不变的第三方库单独成包：网站内容更新后，浏览器仍能复用这部分缓存
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|cookie-es|@remix-run)[\\/]/,
            },
            { name: 'zod', test: /node_modules[\\/]zod[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
  },
})
