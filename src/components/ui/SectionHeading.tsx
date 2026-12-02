import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** 区块标题：标题 + 可选说明 + 右侧操作（例如「全部项目」） */
export function SectionHeading({
  id,
  title,
  description,
  action,
  as: Heading = 'h2',
  className,
}: {
  id?: string
  title: string
  description?: ReactNode
  action?: ReactNode
  as?: 'h1' | 'h2'
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-3', className)}>
      <div className="max-w-2xl">
        <Heading
          id={id}
          className={cn(
            'font-bold tracking-tight text-white',
            Heading === 'h1' ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl',
          )}
        >
          {title}
        </Heading>
        {description && <p className="mt-3 text-base leading-7 text-mist">{description}</p>}
      </div>
      {action}
    </div>
  )
}
