import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** 空状态：说明发生了什么 + 下一步可以做什么 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center',
        className,
      )}
    >
      <p className="text-base font-medium text-foam">{title}</p>
      {description && (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-mist">{description}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
