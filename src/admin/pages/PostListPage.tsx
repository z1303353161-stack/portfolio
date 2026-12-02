import { useState } from 'react'
import { Link } from 'react-router'
import { Eye, EyeOff, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react'
import { api } from '@/api'
import { inputClass } from '@/components/form/styles'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/PageLoader'
import { useConfirm } from '@/context/feedback'
import { toPostInput } from '@/lib/entities'
import { formatDate, formatRelative } from '@/lib/format'
import { readingMinutes } from '@/lib/markdown/reading-time'
import { cn } from '@/lib/utils'
import type { Post } from '@/types'
import { Badge, PageHeader } from '../components/Panel'
import { adminButton, iconButtonClass } from '../components/styles'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'

type StatusFilter = 'all' | 'published' | 'draft'

export default function PostListPage() {
  useAdminTitle('博客管理')
  const { data: posts } = useAdminQuery(() => api.posts.list({ includeDrafts: true }), {
    scopes: ['posts'],
  })
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const run = useApiAction()
  const confirm = useConfirm()

  if (!posts) return <PageLoader />

  const counts = {
    all: posts.length,
    published: posts.filter((p) => p.published).length,
    draft: posts.filter((p) => !p.published).length,
  }
  const keyword = query.trim().toLowerCase()
  const filtered = posts.filter((post) => {
    if (status === 'published' && !post.published) return false
    if (status === 'draft' && post.published) return false
    if (!keyword) return true
    return [post.title, post.summary, post.slug, ...post.tags]
      .join(' ')
      .toLowerCase()
      .includes(keyword)
  })

  const remove = async (post: Post) => {
    const ok = await confirm({
      title: `删除文章「${post.title}」？`,
      message: '删除后无法恢复。如果只是暂时不想展示，可以改为草稿。',
      confirmText: '删除文章',
      danger: true,
    })
    if (ok) await run(() => api.posts.remove(post.id), { success: `已删除「${post.title}」` })
  }

  const togglePublish = (post: Post) =>
    run(() => api.posts.update(post.id, { ...toPostInput(post), published: !post.published }), {
      success: post.published ? `「${post.title}」已改为草稿` : `「${post.title}」已发布`,
    })

  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: 'all', label: '全部' },
    { value: 'published', label: '已发布' },
    { value: 'draft', label: '草稿' },
  ]

  return (
    <>
      <PageHeader
        title="博客管理"
        description="草稿不会出现在前台。文章按日期从新到旧排列。"
        actions={
          <Link to="/admin/posts/new" className={adminButton()}>
            <Plus className="size-4" aria-hidden="true" />
            写文章
          </Link>
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="按状态筛选"
          className="inline-flex w-fit rounded-lg border border-white/15 p-0.5"
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={status === tab.value}
              onClick={() => setStatus(tab.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm transition-colors',
                status === tab.value ? 'bg-white/10 text-foam' : 'text-mist hover:text-foam',
              )}
            >
              {tab.label}
              <span className="ml-1.5 text-xs text-haze">{counts[tab.value]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <label htmlFor="post-search" className="sr-only">
            搜索文章
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-haze"
            aria-hidden="true"
          />
          <input
            id="post-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="按标题、slug 或标签搜索"
            className={cn(inputClass, 'pl-9')}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={posts.length === 0 ? '还没有文章' : '没有符合条件的文章'}
          description={posts.length === 0 ? '写下第一篇技术笔记吧。' : '换个筛选条件或关键词试试。'}
          action={
            posts.length === 0 && (
              <Link to="/admin/posts/new" className={adminButton()}>
                写文章
              </Link>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((post) => (
            <li
              key={post.id}
              className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-abyss-900 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/admin/posts/${post.id}/edit`}
                    className="font-semibold text-white hover:text-accent"
                  >
                    {post.title}
                  </Link>
                  <Badge tone={post.published ? 'accent' : 'warning'}>
                    {post.published ? '已发布' : '草稿'}
                  </Badge>
                </div>
                <p className="mt-1 line-clamp-1 text-sm text-mist">{post.summary}</p>
                <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-haze">
                  <span>{formatDate(post.date)}</span>
                  <span>约 {readingMinutes(post.content)} 分钟</span>
                  <span>更新于 {formatRelative(post.updatedAt)}</span>
                  <span className="truncate">{post.tags.join(' / ')}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-1 self-end sm:self-center">
                {post.published && (
                  <a
                    href={`${import.meta.env.BASE_URL}blog/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={iconButtonClass}
                    aria-label={`在前台查看 ${post.title}（新标签页）`}
                  >
                    <Eye className="size-4" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => togglePublish(post)}
                  className={iconButtonClass}
                  aria-label={post.published ? `把 ${post.title} 改为草稿` : `发布 ${post.title}`}
                  title={post.published ? '改为草稿' : '发布'}
                >
                  {post.published ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Send className="size-4" aria-hidden="true" />
                  )}
                </button>
                <Link
                  to={`/admin/posts/${post.id}/edit`}
                  className={iconButtonClass}
                  aria-label={`编辑 ${post.title}`}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => remove(post)}
                  className={cn(iconButtonClass, 'hover:text-danger')}
                  aria-label={`删除 ${post.title}`}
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
