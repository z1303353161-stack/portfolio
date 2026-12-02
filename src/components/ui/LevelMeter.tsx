import { SKILL_LEVEL_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { SkillLevel } from '@/types'

/** 熟练度：5 个圆点 + 文字；读屏软件读到「熟练度：熟悉，5 级中的第 3 级」 */
export function LevelMeter({ level, className }: { level: SkillLevel; className?: string }) {
  const label = SKILL_LEVEL_LABELS[level]
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={cn('size-1.5 rounded-full', n <= level ? 'bg-accent' : 'bg-white/15')}
          />
        ))}
      </span>
      <span className="w-8 text-xs text-mist" aria-hidden="true">
        {label}
      </span>
      <span className="sr-only">{`熟练度：${label}，5 级中的第 ${level} 级`}</span>
    </span>
  )
}
