import { useState } from 'react'
import { Link } from 'react-router'
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { api } from '@/api'
import { inputClass } from '@/components/form/styles'
import { CoverArt } from '@/components/ui/CoverArt'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/PageLoader'
import { useConfirm } from '@/context/feedback'
import { formatMonth } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Project } from '@/types'
import { Badge, PageHeader } from '../components/Panel'
import { adminButton, iconButtonClass } from '../components/styles'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'

export default function ProjectListPage() {
  useAdminTitle('项目管理')
  const { data: projects } = useAdminQuery(() => api.projects.list(), { scopes: ['projects'] })
  const [query, setQuery] = useState('')
  const run = useApiAction()
  const confirm = useConfirm()

  if (!projects) return <PageLoader />

  const keyword = query.trim().toLowerCase()
  const filtered = keyword
    ? projects.filter((p) =>
        [p.title, p.subtitle, p.slug, ...p.tags].join(' ').toLowerCase().includes(keyword),
      )
    : projects

  const remove = async (project: Project) => {
    const ok = await confirm({
      title: `删除项目「${project.title}」？`,
      message: '删除后前台项目列表、详情页和简历中都不再显示，此操作无法撤销。',
      confirmText: '删除项目',
      danger: true,
    })
    if (ok)
      await run(() => api.projects.remove(project.id), { success: `已删除「${project.title}」` })
  }

  return (
    <>
      <PageHeader
        title="项目管理"
        description="项目按「排序」字段从小到大显示，标记为精选的项目会出现在首页。"
        actions={
          <Link to="/admin/projects/new" className={adminButton()}>
            <Plus className="size-4" aria-hidden="true" />
            新建项目
          </Link>
        }
      />
      <div className="relative mb-4 max-w-sm">
        <label htmlFor="project-search" className="sr-only">
          搜索项目
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-haze"
          aria-hidden="true"
        />
        <input
          id="project-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="按名称、slug 或标签搜索"
          className={cn(inputClass, 'pl-9')}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={projects.length === 0 ? '还没有项目' : '没有找到匹配的项目'}
          description={
            projects.length === 0
              ? '新建第一个项目，它会出现在前台的项目列表中。'
              : '换个关键词试试。'
          }
          action={
            projects.length === 0 && (
              <Link to="/admin/projects/new" className={adminButton()}>
                新建项目
              </Link>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((project) => (
            <li
              key={project.id}
              className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-abyss-900 p-4 sm:flex-row sm:items-center"
            >
              <div className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-lg sm:w-36">
                <CoverArt cover={project.cover} title={project.title} decorative />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/admin/projects/${project.id}/edit`}
                    className="font-semibold text-white hover:text-accent"
                  >
                    {project.title}
                  </Link>
                  {project.featured && <Badge tone="accent">精选</Badge>}
                </div>
                <p className="mt-0.5 truncate text-sm text-mist">{project.subtitle}</p>
                <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-haze">
                  <span>{formatMonth(project.period)}</span>
                  <span>排序 {project.order}</span>
                  <span className="truncate">/{project.slug}</span>
                  <span className="truncate">{project.tags.slice(0, 4).join(' / ')}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-1 self-end sm:self-center">
                <a
                  href={`${import.meta.env.BASE_URL}projects/${project.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={iconButtonClass}
                  aria-label={`在前台查看 ${project.title}（新标签页）`}
                >
                  <Eye className="size-4" aria-hidden="true" />
                </a>
                <Link
                  to={`/admin/projects/${project.id}/edit`}
                  className={iconButtonClass}
                  aria-label={`编辑 ${project.title}`}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => remove(project)}
                  className={cn(iconButtonClass, 'hover:text-danger')}
                  aria-label={`删除 ${project.title}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
