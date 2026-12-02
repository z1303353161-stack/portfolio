import { Link } from 'react-router'
import { PostCard } from '@/components/cards/PostCard'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useSiteData } from '@/context/site-data'

/** 首页最新文章：最近 3 篇 */
export function LatestPosts() {
  const { posts } = useSiteData()
  const latest = posts.slice(0, 3)

  return (
    <section id="blog" aria-labelledby="blog-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          id="blog-title"
          title="博客"
          description="实训过程中整理的技术笔记。"
          action={
            posts.length > 0 && (
              <Link
                to="/blog"
                className="text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                查看全部 {posts.length} 篇文章
              </Link>
            )
          }
        />
        {latest.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="mt-10 text-mist">还没有发布文章。</p>
        )}
      </Container>
    </section>
  )
}
