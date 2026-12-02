import type { TocItem } from '@/lib/markdown/toc'
import { cn } from '@/lib/utils'

/** 文章目录：h2 / h3 两级，当前阅读位置高亮 */
export function TableOfContents({
  items,
  activeId,
  className,
}: {
  items: TocItem[]
  activeId: string | null
  className?: string
}) {
  if (items.length === 0) return null
  return (
    <ol className={cn('space-y-0.5 border-l border-white/10', className)}>
      {items.map((item) => {
        const active = item.id === activeId
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active ? 'location' : undefined}
              className={cn(
                '-ml-px block border-l-2 py-1.5 pr-2 text-sm leading-5 transition-colors',
                item.depth >= 3 ? 'pl-7' : 'pl-4',
                active
                  ? 'border-accent text-white'
                  : 'border-transparent text-mist hover:border-white/30 hover:text-foam',
              )}
            >
              {item.text}
            </a>
          </li>
        )
      })}
    </ol>
  )
}
