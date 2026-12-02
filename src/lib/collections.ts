import type { Post } from '@/types'

/** 统计标签出现次数，按次数降序、再按名称排序 */
export function tagStats(items: Array<{ tags: string[] }>): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>()
  for (const item of items) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN'))
}

/** 博客筛选：标签精确匹配 + 关键词（标题、摘要、标签、正文，不区分大小写） */
export function filterPosts(posts: Post[], filters: { tag?: string; query?: string }): Post[] {
  const tag = filters.tag?.trim() ?? ''
  const keywords = (filters.query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  return posts.filter((post) => {
    if (tag && !post.tags.includes(tag)) return false
    if (keywords.length === 0) return true
    const haystack = [post.title, post.summary, post.tags.join(' '), post.content]
      .join('\n')
      .toLowerCase()
    return keywords.every((keyword) => haystack.includes(keyword))
  })
}

/** 相邻文章（posts 按日期倒序）：older 为更早的一篇（上一篇），newer 为更新的一篇（下一篇） */
export function adjacentPosts(posts: Post[], slug: string): { older?: Post; newer?: Post } {
  const index = posts.findIndex((p) => p.slug === slug)
  if (index === -1) return {}
  return { newer: posts[index - 1], older: posts[index + 1] }
}
