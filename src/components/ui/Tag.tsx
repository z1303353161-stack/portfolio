import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** 技术标签（静态展示） */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs leading-5 text-mist',
        className,
      )}
    >
      {children}
    </span>
  )
}

interface FilterOption {
  value: string
  label: string
  count?: number
}

/** 标签筛选：一组可切换的按钮，aria-pressed 表示选中状态 */
export function FilterChips({
  options,
  value,
  onChange,
  label,
}: {
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value || '__all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors',
              active
                ? 'border-accent bg-accent/15 text-foam'
                : 'border-white/12 text-mist hover:border-white/30 hover:text-foam',
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className={cn('text-xs', active ? 'text-accent' : 'text-haze')}>
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
