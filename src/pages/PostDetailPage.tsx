import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, CalendarDays, Clock } from 'lucide-react'
import { MarkdownContent } from '@/components/markdown/MarkdownContent'
import { TableOfContents } from '@/components/markdown/TableOfContents'
import { Container } from '@/components/ui/Container'
import { CoverArt } from '@/components/ui/CoverArt'
import { useSiteData } from '@/context/site-data'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useScrollSpy } from '@/hooks/useScrollSpy'
import { adjacentPosts } from '@/lib/collections'
import { formatDate } from '@/lib/format'
import { readingMinutes } from '@/lib/markdown/reading-time'
import { extractToc } from '@/lib/markdown/toc'
import { NotFoundContent } from './NotFoundPage'

export default function PostDetailPage() {
  const { slug = '' } = useParams()
  const { posts } = useSiteData()
  const post = posts.find((p) => p.slug === slug)
  const toc = useMemo(() => (post ? extractToc(post.content) : []), [post])
  const activeId = useScrollSpy(
    toc.map((item) => item.id),
    112,
  )
  useDocumentTitle(post ? post.title : '文章不存在')

  if (!post) {
    return (
      <NotFoundContent
        title="没有找到这篇文章"
        description="文章可能还没有发布，或者已经被删除。可以回到博客列表看看其他文章。"
      />
    )
  }

  const { older, newer } = adjacentPosts(posts, post.slug)

  return (
    <article className="pb-8 pt-8 sm:pt-12">
      <Container>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm text-mist hover:text-accent"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          返回博客
        </Link>

        <header className="mt-6 max-w-3xl">
          <ul className="flex flex-wrap gap-2" aria-label="标签">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  to={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex rounded-full border border-white/12 px-3 py-0.5 text-sm text-mist hover:border-accent/60 hover:text-foam"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
          <h1 className="mt-5 text-[1.75rem] font-bold leading-snug tracking-tight text-white sm:text-[2.6rem] sm:leading-[1.2]">
            {post.title}
          </h1>
          <p className="mt-5 text-lg leading-8 text-mist">{post.summary}</p>
          <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-haze">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4" aria-hidden="true" />
              <time dateTime={post.date}>{formatDate(post.date)}</time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden="true" />约 {readingMinutes(post.content)}{' '}
              分钟读完
            </span>
          </p>
        </header>

        <div className="mt-8 aspect-[16/5] overflow-hidden rounded-2xl border border-white/10">
          <CoverArt cover={post.cover} title={post.title} />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_15rem] xl:gap-16">
          <div className="min-w-0">
            {toc.length > 0 && (
              <details className="mb-8 rounded-xl border border-white/10 bg-abyss-900/50 p-4 lg:hidden">
                <summary className="cursor-pointer text-sm font-semibold text-foam">
                  目录（{toc.length}）
                </summary>
                <nav aria-label="文章目录" className="mt-3">
                  <TableOfContents items={toc} activeId={activeId} />
                </nav>
              </details>
            )}
            <MarkdownContent content={post.content} className="max-w-3xl" />

            <nav
              aria-label="上一篇和下一篇"
              className="mt-16 grid max-w-3xl gap-4 border-t border-white/10 pt-8 sm:grid-cols-2"
            >
              {older ? (
                <Link
                  to={`/blog/${older.slug}`}
                  className="rounded-xl border border-white/10 p-5 transition-colors hover:border-accent/50"
                >
                  <span className="text-xs text-haze">上一篇</span>
                  <span className="mt-1.5 block font-medium leading-6 text-foam">
                    {older.title}
                  </span>
                </Link>
              ) : (
                <span className="hidden sm:block" />
              )}
              {newer && (
                <Link
                  to={`/blog/${newer.slug}`}
                  className="rounded-xl border border-white/10 p-5 transition-colors hover:border-accent/50 sm:text-right"
                >
                  <span className="text-xs text-haze">下一篇</span>
                  <span className="mt-1.5 block font-medium leading-6 text-foam">
                    {newer.title}
                  </span>
                </Link>
              )}
            </nav>
          </div>

          {toc.length > 0 && (
            <aside className="hidden lg:block">
              <nav aria-label="文章目录" className="sticky top-24">
                <p className="mb-3 text-sm font-semibold text-foam">目录</p>
                <TableOfContents items={toc} activeId={activeId} />
              </nav>
            </aside>
          )}
        </div>
      </Container>
    </article>
  )
}
