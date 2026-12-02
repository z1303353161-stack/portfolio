import { describe, expect, it } from 'vitest'
import { filterPosts, adjacentPosts, tagStats } from '../collections'
import { contrastRatio, readableInk, INK_DARK, INK_LIGHT } from '../color'
import { formatDate, formatMonth, formatRelative } from '../format'
import { buildMailto, slugify } from '../utils'
import type { Post } from '@/types'

function post(slug: string, date: string, tags: string[], extra: Partial<Post> = {}): Post {
  return {
    id: `post-${slug}`,
    slug,
    title: slug,
    summary: '',
    tags,
    cover: { motif: 'waves', palette: 'lagoon' },
    date,
    published: true,
    content: '',
    createdAt: `${date}T00:00:00.000Z`,
    updatedAt: `${date}T00:00:00.000Z`,
    ...extra,
  }
}

describe('文本工具', () => {
  it('slugify 只保留英文和数字', () => {
    expect(slugify('Hello, World! 2026')).toBe('hello-world-2026')
    expect(slugify('用 PRD + TECH_DESIGN 驱动')).toBe('prd-tech-design')
    expect(slugify('全中文标题')).toBe('')
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu')
  })

  it('mailto 链接：空格编码为 %20、换行编码为 CRLF', () => {
    const href = buildMailto('me@example.com', '你好 世界', '第一行\n第二行')
    expect(href.startsWith('mailto:me@example.com?')).toBe(true)
    expect(href).toContain('subject=%E4%BD%A0%E5%A5%BD%20%E4%B8%96%E7%95%8C')
    expect(href).toContain('%0D%0A')
    expect(href).not.toContain('+')
  })

  it('日期格式化不受时区影响', () => {
    expect(formatDate('2026-10-09')).toBe('2026 年 10 月 9 日')
    expect(formatMonth('2026-10')).toBe('2026 年 10 月')
    const now = Date.parse('2026-12-02T10:00:00Z')
    expect(formatRelative('2026-12-02T09:59:30Z', now)).toBe('刚刚')
    expect(formatRelative('2026-12-02T09:00:00Z', now)).toBe('1 小时前')
    expect(formatRelative('2026-11-29T10:00:00Z', now)).toBe('3 天前')
  })
})

describe('颜色对比度', () => {
  it('计算 WCAG 对比度并为强调色选择可读的文字颜色', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0)
    // 默认强调色在深海背景上作为文字满足 AA（≥ 4.5）
    expect(contrastRatio('#2DD4BF', '#0B2A44')).toBeGreaterThan(4.5)
    expect(readableInk('#2DD4BF')).toBe(INK_DARK)
    expect(readableInk('#1B4A72')).toBe(INK_LIGHT)
  })
})

describe('博客列表工具', () => {
  const posts = [
    post('c', '2026-10-30', ['部署', 'Vite'], { content: '把网站部署到 GitHub Pages' }),
    post('b', '2026-10-16', ['Chrome 扩展']),
    post('a', '2026-10-09', ['AI 编程', 'Vite'], { title: '用 PRD 驱动 AI 编程' }),
  ]

  it('统计标签次数并按次数排序', () => {
    expect(tagStats(posts)[0]).toEqual({ tag: 'Vite', count: 2 })
  })

  it('按标签和关键词（标题、正文，不区分大小写）筛选', () => {
    expect(filterPosts(posts, { tag: 'Vite' }).map((p) => p.slug)).toEqual(['c', 'a'])
    expect(filterPosts(posts, { query: 'github pages' }).map((p) => p.slug)).toEqual(['c'])
    expect(filterPosts(posts, { query: 'prd ai' }).map((p) => p.slug)).toEqual(['a'])
    expect(filterPosts(posts, { tag: 'Vite', query: '不存在' })).toEqual([])
  })

  it('上一篇是更早的文章，下一篇是更新的文章', () => {
    expect(adjacentPosts(posts, 'b')).toEqual({ newer: posts[0], older: posts[2] })
    expect(adjacentPosts(posts, 'c').newer).toBeUndefined()
    expect(adjacentPosts(posts, 'missing')).toEqual({})
  })
})
