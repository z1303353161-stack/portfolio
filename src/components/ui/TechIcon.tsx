import {
  Code,
  Database,
  Layers,
  Network,
  Sparkles,
  SquareTerminal,
  type LucideIcon,
} from 'lucide-react'
import { BRAND_ICONS } from '@/lib/tech-icons'

const GENERIC: Record<string, LucideIcon> = {
  database: Database,
  api: Network,
  sparkles: Sparkles,
  code: Code,
  terminal: SquareTerminal,
  layers: Layers,
}

/** 技术图标：优先使用品牌图标，未知的键显示通用代码图标。统一用 currentColor，保证深色背景下的对比度 */
export function TechIcon({ name, className }: { name: string; className?: string }) {
  const brand = BRAND_ICONS[name]
  if (brand) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d={brand.path} />
      </svg>
    )
  }
  const Generic = GENERIC[name] ?? Code
  return <Generic className={className} aria-hidden="true" strokeWidth={1.75} />
}

/** GitHub 图标（lucide 不再提供品牌图标） */
export function GithubIcon({ className }: { className?: string }) {
  return <TechIcon name="github" className={className} />
}
