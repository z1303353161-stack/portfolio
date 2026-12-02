import { useSearchParams } from 'react-router'
import { Search } from 'lucide-react'
import { PostCard } from '@/components/cards/PostCard'
import { inputClass } from '@/components/form/styles'
import { buttonClass } from '@/components/ui/button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { FilterChips } from '@/components/ui/Tag'
import { useSiteData } from '@/context/site-data'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { filterPosts, tagStats } from '@/lib/collections'
import { cn } from '@/lib/utils'

export default function BlogPage() {
  useDocumentTitle('博客')
  const { posts } = useSiteData()
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag') ?? ''
  const query = params.get('q') ?? ''
  const results = filterPosts(posts, { tag, query })
  const filtering = Boolean(tag || query.trim())

  // 筛选条件写进 URL，方便分享和刷新后保留
  const update = (next: { tag?: string; q?: string }) => {
    const merged = { tag, q: query, ...next }
    const search = new URLSearchParams()
    if (merged.tag) search.set('tag', merged.tag)
    if (merged.q) search.set('q', merged.q)
    setParams(search, { replace: true })
  }

  const options = [
    { value: '', label: '全部', count: posts.length },
    ...tagStats(posts).map(({ tag: value, count }) => ({ value, label: value, count })),
  ]

  return (
    <Container className="pb-8 pt-10 sm:pt-14">
      <SectionHeading as="h1" title="博客" description="AI 编程实训过程中整理的技术笔记。" />

      <div className="mt-8 space-y-4">
        <div className="relative max-w-md">
          <label htmlFor="blog-search" className="sr-only">
            搜索文章
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-haze"
            aria-hidden="true"
          />
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="搜索标题、摘要或正文"
            className={cn(inputClass, 'rounded-full pl-9')}
          />
        </div>
        <FilterChips
          label="按标签筛选"
          options={options}
          value={tag}
          onChange={(value) => update({ tag: value })}
        />
      </div>

      <p role="status" className="mt-6 text-sm text-haze">
        {filtering ? `找到 ${results.length} 篇文章` : `共 ${posts.length} 篇文章`}
      </p>

      {results.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((post) => (
            <PostCard key={post.id} post={post} headingLevel="h2" />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-4"
          title={posts.length === 0 ? '还没有发布文章' : '没有找到相关文章'}
          description={posts.length === 0 ? undefined : '换个关键词试试，或者清除筛选条件。'}
          action={
            filtering && (
              <button
                type="button"
                onClick={() => setParams({}, { replace: true })}
                className={buttonClass({ variant: 'secondary' })}
              >
                清除筛选
              </button>
            )
          }
        />
      )}
    </Container>
  )
}
