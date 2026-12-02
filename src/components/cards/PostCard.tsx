import { Link } from 'react-router'
import { CalendarDays, Clock } from 'lucide-react'
import { CoverArt } from '@/components/ui/CoverArt'
import { Tag } from '@/components/ui/Tag'
import { formatDate } from '@/lib/format'
import { readingMinutes } from '@/lib/markdown/reading-time'
import { cn } from '@/lib/utils'
import type { Post } from '@/types'

/** 文章卡片：封面条 + 日期 / 阅读时长 + 标题 + 摘要 + 标签 */
export function PostCard({
  post,
  headingLevel = 'h3',
  className,
}: {
  post: Post
  headingLevel?: 'h2' | 'h3'
  className?: string
}) {
  const Heading = headingLevel
  return (
    <article
      className={cn(
        'relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-abyss-900/50 transition-colors hover:border-accent/45',
        'has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent',
        className,
      )}
    >
      <div className="aspect-[16/5] overflow-hidden border-b border-white/5">
        <CoverArt cover={post.cover} title={post.title} decorative />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-haze">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            <time dateTime={post.date}>{formatDate(post.date)}</time>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" />约 {readingMinutes(post.content)}{' '}
            分钟读完
          </span>
        </p>
        <Heading className="mt-3 text-lg font-semibold leading-snug text-white">
          <Link
            to={`/blog/${post.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {post.title}
          </Link>
        </Heading>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-mist">{post.summary}</p>
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-5" aria-label="标签">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Tag>{tag}</Tag>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
