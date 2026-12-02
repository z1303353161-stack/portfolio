import { createId } from '@/lib/crypto'
import { postInputSchema } from '@/lib/schemas'
import type { Post, PostInput } from '@/types'
import { readContent, writeContent } from './db'
import { ApiError, assertUniqueSlug, parseOrThrow } from './errors'
import { requireAuth } from './session'

/** 按日期倒序，同一天按创建时间倒序 */
export function sortPosts(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  )
}

export const postsApi = {
  /** 默认只返回已发布文章；后台传 includeDrafts 获取全部 */
  async list(options: { includeDrafts?: boolean } = {}): Promise<Post[]> {
    const posts = readContent('posts')
    return sortPosts(options.includeDrafts ? posts : posts.filter((p) => p.published))
  },

  async get(id: string): Promise<Post> {
    const post = readContent('posts').find((p) => p.id === id)
    if (!post) throw new ApiError('NOT_FOUND', '这篇文章不存在或已被删除')
    return post
  },

  /** 前台按 slug 取文章：草稿视为不存在 */
  async getBySlug(slug: string, options: { includeDrafts?: boolean } = {}): Promise<Post | null> {
    const post = readContent('posts').find((p) => p.slug === slug)
    if (!post || (!post.published && !options.includeDrafts)) return null
    return post
  },

  async create(input: PostInput): Promise<Post> {
    await requireAuth()
    const data = parseOrThrow(postInputSchema, input)
    const posts = readContent('posts')
    assertUniqueSlug(posts, data.slug)
    const now = new Date().toISOString()
    const post: Post = { ...data, id: createId('post'), createdAt: now, updatedAt: now }
    writeContent('posts', [...posts, post])
    return post
  },

  async update(id: string, input: PostInput): Promise<Post> {
    await requireAuth()
    const data = parseOrThrow(postInputSchema, input)
    const posts = readContent('posts')
    const index = posts.findIndex((p) => p.id === id)
    if (index === -1) throw new ApiError('NOT_FOUND', '这篇文章不存在或已被删除')
    assertUniqueSlug(posts, data.slug, id)
    const updated: Post = { ...posts[index], ...data, updatedAt: new Date().toISOString() }
    posts[index] = updated
    writeContent('posts', posts)
    return updated
  },

  async remove(id: string): Promise<void> {
    await requireAuth()
    const posts = readContent('posts')
    if (!posts.some((p) => p.id === id)) throw new ApiError('NOT_FOUND', '这篇文章不存在或已被删除')
    writeContent(
      'posts',
      posts.filter((p) => p.id !== id),
    )
  },
}
