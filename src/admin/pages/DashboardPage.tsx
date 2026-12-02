import { Link } from 'react-router'
import {
  CircleAlert,
  Download,
  FilePlus2,
  FolderPlus,
  MessageSquare,
  NotebookPen,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { api } from '@/api'
import { PageLoader } from '@/components/ui/PageLoader'
import { formatBytes, formatDateTime, formatRelative } from '@/lib/format'
import { downloadJson } from '@/lib/utils'
import { Badge, PageHeader, Panel } from '../components/Panel'
import { adminButton } from '../components/styles'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'

const CONTENT_NAMES = {
  profile: '个人信息',
  skills: '技能',
  projects: '项目',
  posts: '文章',
  settings: '站点设置',
} as const

function StatCard({
  label,
  value,
  detail,
  to,
}: {
  label: string
  value: number
  detail: string
  to: string
}) {
  return (
    <Link
      to={to}
      className="rounded-xl border border-white/[0.08] bg-abyss-900 p-4 transition-colors hover:border-accent/40 sm:p-5"
    >
      <p className="text-sm text-mist">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-white">{value}</p>
      <p className="mt-1 text-xs text-haze">{detail}</p>
    </Link>
  )
}

function QuickAction({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <Link to={to} className={adminButton('subtle', 'md', 'justify-start')}>
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </Link>
  )
}

export default function DashboardPage() {
  useAdminTitle('仪表盘')
  const run = useApiAction()
  const { data, error } = useAdminQuery(
    async () => {
      const [projects, posts, skills, messages, status] = await Promise.all([
        api.projects.list(),
        api.posts.list({ includeDrafts: true }),
        api.skills.list(),
        api.messages.list(),
        api.system.status(),
      ])
      return { projects, posts, skills, messages, status }
    },
    { scopes: ['projects', 'posts', 'skills', 'messages', 'profile', 'settings'] },
  )

  if (error) return <p className="text-danger">数据加载失败，请刷新页面重试。</p>
  if (!data) return <PageLoader />

  const { projects, posts, skills, messages, status } = data
  const published = posts.filter((p) => p.published).length
  const unread = messages.filter((m) => !m.read).length
  const categories = new Set(skills.map((s) => s.category)).size
  const byUpdated = <T extends { updatedAt: string }>(list: T[]) =>
    [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)

  const exportBackup = async () => {
    const result = await run(() => api.backup.exportAll(), { success: '备份已导出' })
    if (result.ok)
      downloadJson(`zyh-portfolio-backup-${result.data.exportedAt.slice(0, 10)}.json`, result.data)
  }

  return (
    <>
      <PageHeader title="仪表盘" description="内容概览和常用操作。前台的所有内容都在这里维护。" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="项目"
          value={projects.length}
          detail={`其中精选 ${projects.filter((p) => p.featured).length} 个`}
          to="/admin/projects"
        />
        <StatCard
          label="文章"
          value={posts.length}
          detail={`已发布 ${published} 篇，草稿 ${posts.length - published} 篇`}
          to="/admin/posts"
        />
        <StatCard
          label="技能"
          value={skills.length}
          detail={`分布在 ${categories} 个分类`}
          to="/admin/skills"
        />
        <StatCard
          label="留言"
          value={messages.length}
          detail={unread > 0 ? `${unread} 条未读` : '没有未读留言'}
          to="/admin/messages"
        />
      </div>

      {status.pendingSeedUpdate.length > 0 && (
        <div className="mt-6 flex gap-3 rounded-xl border border-sand/30 bg-sand/[0.06] p-4 text-sm leading-6">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-sand" aria-hidden="true" />
          <p className="text-foam">
            仓库中的默认内容（{status.pendingSeedUpdate.map((key) => CONTENT_NAMES[key]).join('、')}
            ）有更新。因为你在后台修改过这些内容，已保留你的修改，只追加了新增的条目。如需完全同步，可以在
            <Link to="/admin/settings" className="mx-1 text-accent underline underline-offset-4">
              站点设置
            </Link>
            中恢复默认数据。
          </p>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel
            title="最近更新的文章"
            actions={
              <Link to="/admin/posts" className="text-sm text-accent hover:underline">
                全部文章
              </Link>
            }
          >
            <ul className="divide-y divide-white/[0.06]">
              {byUpdated(posts).map((post) => (
                <li key={post.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link
                      to={`/admin/posts/${post.id}/edit`}
                      className="block truncate text-sm text-foam hover:text-accent"
                    >
                      {post.title}
                    </Link>
                    <p className="text-xs text-haze" title={formatDateTime(post.updatedAt)}>
                      更新于 {formatRelative(post.updatedAt)}
                    </p>
                  </div>
                  <Badge tone={post.published ? 'accent' : 'warning'}>
                    {post.published ? '已发布' : '草稿'}
                  </Badge>
                </li>
              ))}
              {posts.length === 0 && <li className="py-4 text-sm text-haze">还没有文章。</li>}
            </ul>
          </Panel>
          <Panel
            title="最近更新的项目"
            actions={
              <Link to="/admin/projects" className="text-sm text-accent hover:underline">
                全部项目
              </Link>
            }
          >
            <ul className="divide-y divide-white/[0.06]">
              {byUpdated(projects).map((project) => (
                <li key={project.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link
                      to={`/admin/projects/${project.id}/edit`}
                      className="block truncate text-sm text-foam hover:text-accent"
                    >
                      {project.title}
                    </Link>
                    <p className="text-xs text-haze" title={formatDateTime(project.updatedAt)}>
                      更新于 {formatRelative(project.updatedAt)}
                    </p>
                  </div>
                  {project.featured && <Badge tone="accent">精选</Badge>}
                </li>
              ))}
              {projects.length === 0 && <li className="py-4 text-sm text-haze">还没有项目。</li>}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="快捷操作">
            <div className="grid grid-cols-1 gap-2">
              <QuickAction to="/admin/posts/new" icon={FilePlus2} label="写一篇文章" />
              <QuickAction to="/admin/projects/new" icon={FolderPlus} label="新建项目" />
              <QuickAction to="/admin/profile" icon={UserRound} label="编辑个人信息" />
              <QuickAction to="/admin/messages" icon={MessageSquare} label="查看留言" />
              <button
                type="button"
                onClick={exportBackup}
                className={adminButton('subtle', 'md', 'justify-start')}
              >
                <Download className="size-4" aria-hidden="true" />
                导出备份
              </button>
            </div>
          </Panel>
          <Panel title="数据存储">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-mist">存储位置</dt>
                <dd className="text-foam">
                  {status.storage === 'localStorage' ? '浏览器 localStorage' : '内存（刷新后丢失）'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-mist">已用空间</dt>
                <dd className="tabular-nums text-foam">{formatBytes(status.usedBytes)}</dd>
              </div>
            </dl>
            <p className="mt-4 flex gap-2 text-xs leading-5 text-haze">
              <NotebookPen className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              数据保存在当前浏览器中。要让所有访客看到修改，请在站点设置中「导出发布内容」并重新部署。
            </p>
          </Panel>
        </div>
      </div>
    </>
  )
}
