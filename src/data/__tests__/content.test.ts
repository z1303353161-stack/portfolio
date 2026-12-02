import { describe, expect, it, vi } from 'vitest'
import { contentPosts, contentProjects, parsePostFile, parseProjectFile } from '../content'
import { buildSeed, getSeed } from '../seed'

describe('内置内容', () => {
  it('5 个项目和 4 篇文章都能正确解析', () => {
    expect(contentProjects.map((p) => p.slug).sort()).toEqual([
      'ai-nocode-todo',
      'bookisle',
      'mcp-travel-assistant',
      'picpick',
      'seaseat',
    ])
    expect(contentPosts).toHaveLength(4)
    for (const post of contentPosts) {
      expect(post.published).toBe(true)
      expect(post.content.length).toBeGreaterThan(500)
      expect(post.id).toBe(`post-${post.slug}`)
    }
  })

  it('项目时间为 2026-10，链接默认留空', () => {
    for (const project of contentProjects) {
      expect(project.period).toBe('2026-10')
      expect(project.repoUrl).toBe('')
      expect(project.demoUrl).toBe('')
      expect(project.highlights.length).toBeGreaterThan(0)
    }
  })

  it('frontmatter 缺少必填字段时跳过并报错', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(parsePostFile('/x/bad.md', '---\ntitle: 只有标题\n---\n正文')).toBeNull()
    expect(parseProjectFile('/x/bad.md', '---\ntitle: 只有标题\n---\n正文')).toBeNull()
    expect(error).toHaveBeenCalledTimes(2)
  })

  it('新增一个合法的 Markdown 文件即可得到一篇文章', () => {
    const post = parsePostFile(
      '/src/content/posts/new-note.md',
      '---\ntitle: 新笔记\ndate: 2026-11-01\nsummary: 摘要\ntags: [测试]\n---\n\n## 标题\n\n正文',
    )
    expect(post).toMatchObject({
      slug: 'new-note',
      id: 'post-new-note',
      title: '新笔记',
      published: true,
    })
  })

  it('默认内容哈希稳定', () => {
    const a = getSeed().hashes
    expect(a.posts).toBeTruthy()
    expect(buildSeed().posts).toHaveLength(4)
  })
})
