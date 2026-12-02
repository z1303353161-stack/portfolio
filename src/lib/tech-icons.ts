import {
  siClaude,
  siCss,
  siCursor,
  siElectron,
  siFlask,
  siGit,
  siGithub,
  siGithubactions,
  siGooglechrome,
  siHtml5,
  siJavascript,
  siMarkdown,
  siModelcontextprotocol,
  siNodedotjs,
  siPython,
  siReact,
  siSqlite,
  siTailwindcss,
  siTypescript,
  siVite,
  siVitest,
  siVuedotjs,
  siZod,
  type SimpleIcon,
} from 'simple-icons'

/**
 * 技术品牌图标（simple-icons，CC0），按需引入。
 * 只收录在 18px 下仍能辨认的图标（MySQL、GitHub Pages 等文字标志在小尺寸下看不清，用通用图标代替）。
 */
export const BRAND_ICONS: Record<string, SimpleIcon> = {
  html5: siHtml5,
  css: siCss,
  javascript: siJavascript,
  typescript: siTypescript,
  python: siPython,
  vue: siVuedotjs,
  react: siReact,
  tailwindcss: siTailwindcss,
  vite: siVite,
  electron: siElectron,
  chrome: siGooglechrome,
  flask: siFlask,
  sqlite: siSqlite,
  nodejs: siNodedotjs,
  git: siGit,
  github: siGithub,
  githubactions: siGithubactions,
  claude: siClaude,
  cursor: siCursor,
  mcp: siModelcontextprotocol,
  markdown: siMarkdown,
  vitest: siVitest,
  zod: siZod,
}

/** 通用概念图标（lucide），见 TechIcon 组件 */
export const GENERIC_ICON_KEYS = [
  'database',
  'api',
  'sparkles',
  'code',
  'terminal',
  'layers',
] as const

export const GENERIC_ICON_LABELS: Record<(typeof GENERIC_ICON_KEYS)[number], string> = {
  database: '数据库（通用）',
  api: '接口（通用）',
  sparkles: 'AI（通用）',
  code: '代码（通用）',
  terminal: '终端（通用）',
  layers: '框架（通用）',
}

/** 后台「图标」下拉框的选项 */
export const TECH_ICON_OPTIONS: Array<{ value: string; label: string }> = [
  ...Object.entries(BRAND_ICONS).map(([value, icon]) => ({ value, label: icon.title })),
  ...GENERIC_ICON_KEYS.map((value) => ({ value, label: GENERIC_ICON_LABELS[value] })),
]
