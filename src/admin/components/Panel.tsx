import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** 后台页面标题区：标题 + 说明 + 右侧操作 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-mist">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** 后台内容面板 */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn('rounded-xl border border-white/[0.08] bg-abyss-900 p-5 sm:p-6', className)}
    >
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-white">{title}</h2>}
            {description && <p className="mt-1 text-sm leading-6 text-mist">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

/** 状态徽标：已发布 / 草稿 / 精选 / 未读 */
export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'accent' | 'warning' | 'neutral' | 'coral'
  children: ReactNode
}) {
  const tones = {
    accent: 'border-accent/40 bg-accent/10 text-accent',
    warning: 'border-sand/40 bg-sand/10 text-sand',
    coral: 'border-coral/40 bg-coral/10 text-coral',
    neutral: 'border-white/15 bg-white/[0.04] text-mist',
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

/** 表单底部的固定操作栏 */
export function FormActions({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-abyss-950/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <p className="text-xs text-haze">{note}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}
