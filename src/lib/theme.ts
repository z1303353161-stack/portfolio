import { readableInk } from './color'

/**
 * 运行时切换强调色：Tailwind v4 的主题色都是 CSS 变量，
 * 覆盖 <html> 上的 --color-accent 后，所有 text-accent / bg-accent 等工具类立即生效。
 */
export function applyAccentColor(hex: string): void {
  const root = document.documentElement
  root.style.setProperty('--color-accent', hex)
  root.style.setProperty('--color-accent-ink', readableInk(hex))
}

/** 强调色预设（深海色系），后台设置页使用 */
export const ACCENT_PRESETS = [
  { name: '海水青', value: '#2DD4BF' },
  { name: '浅海蓝', value: '#38BDF8' },
  { name: '海藻绿', value: '#4ADE80' },
  { name: '珊瑚橙', value: '#FF8C7A' },
  { name: '沙滩金', value: '#FBBF24' },
] as const
