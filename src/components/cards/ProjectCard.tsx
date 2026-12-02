import { Link } from 'react-router'
import { CalendarDays } from 'lucide-react'
import { CoverArt } from '@/components/ui/CoverArt'
import { Tag } from '@/components/ui/Tag'
import { formatMonth } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Project } from '@/types'

/** 项目卡片：整张卡片可点击（标题链接覆盖全卡），键盘聚焦时整卡高亮 */
export function ProjectCard({
  project,
  headingLevel = 'h3',
  className,
}: {
  project: Project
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
      <div className="aspect-[16/9] overflow-hidden border-b border-white/5">
        <CoverArt cover={project.cover} title={project.title} decorative />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Heading className="text-lg font-semibold leading-snug text-white">
          <Link
            to={`/projects/${project.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {project.title}
          </Link>
        </Heading>
        <p className="mt-1 text-sm leading-6 text-mist">{project.subtitle}</p>
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="技术标签">
          {project.tags.slice(0, 4).map((tag) => (
            <li key={tag}>
              <Tag>{tag}</Tag>
            </li>
          ))}
          {project.tags.length > 4 && (
            <li>
              <Tag>+{project.tags.length - 4}</Tag>
            </li>
          )}
        </ul>
        <p className="mt-auto flex items-center gap-1.5 pt-5 text-xs text-haze">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {formatMonth(project.period)}
        </p>
      </div>
    </article>
  )
}
