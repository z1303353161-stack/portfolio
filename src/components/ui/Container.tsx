import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** 内容容器：最大宽度 1200px，两侧留白随屏幕变化 */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto w-full max-w-content px-5 sm:px-6 lg:px-8', className)}>
      {children}
    </div>
  )
}
