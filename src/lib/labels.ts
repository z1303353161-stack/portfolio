import type { CoverMotif, CoverPalette, SkillCategory, SkillLevel } from '@/types'

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  language: '编程语言',
  frontend: '前端',
  backend: '后端与数据',
  tools: '工具与 AI',
}

/** 熟练度用文字表述，避免百分比带来的「虚假精确」 */
export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  1: '了解',
  2: '入门',
  3: '熟悉',
  4: '熟练',
  5: '精通',
}

export const COVER_MOTIF_LABELS: Record<CoverMotif, string> = {
  frame: '相框',
  book: '书本',
  seats: '座位',
  checklist: '清单',
  route: '路线',
  docs: '文档',
  code: '代码',
  globe: '地球',
  waves: '波浪',
}

export interface PaletteColors {
  label: string
  from: string
  to: string
  /** 图案线条颜色 */
  ink: string
  /** 高亮颜色 */
  glow: string
}

/** 封面配色：都是深海色系，图案线条在深色底上保持清晰 */
export const COVER_PALETTES_MAP: Record<CoverPalette, PaletteColors> = {
  lagoon: { label: '潟湖青', from: '#0E6B68', to: '#08263A', ink: '#A7F3EB', glow: '#2DD4BF' },
  reef: { label: '珊瑚礁', from: '#9C463C', to: '#0B2A44', ink: '#FFD7CC', glow: '#FF8C7A' },
  kelp: { label: '海藻林', from: '#1D5E3B', to: '#082236', ink: '#BBF7D0', glow: '#4ADE80' },
  abyss: { label: '深渊蓝', from: '#17466E', to: '#04111D', ink: '#BAE6FD', glow: '#38BDF8' },
  sunlit: { label: '透光层', from: '#8A6A2A', to: '#0B2A44', ink: '#FDE68A', glow: '#FBBF24' },
  glacier: { label: '冰川蓝', from: '#1E5A86', to: '#061A2B', ink: '#E0F2FE', glow: '#7DD3FC' },
}
