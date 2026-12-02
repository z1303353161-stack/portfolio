import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { contentPosts } from '@/data/content'
import { extractToc } from '@/lib/markdown/toc'
import { MarkdownContent } from '../MarkdownContent'

function renderMarkdown(content: string, basename?: string) {
  return render(
    <MemoryRouter
      basename={basename}
      initialEntries={[basename ? `${basename}/blog/test` : '/blog/test']}
    >
      <MarkdownContent content={content} />
    </MemoryRouter>,
  )
}

const sample = `
# 标题一

## 为什么需要 PRD

### 写清楚 \`TECH_DESIGN\`

## 为什么需要 PRD

## [带链接的标题](https://example.com)

| 阶段 | 产出 |
|---|---|
| PRD | \`PRD.md\` |

- [x] 已完成
- [ ] 未完成

\`\`\`ts
const answer: number = 42
\`\`\`

[站内链接](/projects/picpick) [外部链接](https://github.com) [锚点](#为什么需要-prd)

<script>window.hacked = true</script>

[危险链接](javascript:alert(1))
`

describe('Markdown 渲染', () => {
  it('标题带 id，并且目录中的每个 id 都能在页面上找到', () => {
    const { container } = renderMarkdown(sample)
    const toc = extractToc(sample)
    expect(toc.map((item) => item.id)).toEqual([
      '为什么需要-prd',
      '写清楚-tech_design',
      '为什么需要-prd-1',
      '带链接的标题',
    ])
    for (const item of toc) {
      expect(container.querySelector(`[id="${item.id}"]`), item.id).not.toBeNull()
    }
  })

  it('所有内置文章的目录 id 都与渲染结果一致', () => {
    for (const post of contentPosts) {
      const { container, unmount } = renderMarkdown(post.content)
      const toc = extractToc(post.content)
      expect(toc.length).toBeGreaterThan(3)
      for (const item of toc) {
        expect(
          container.querySelector(`[id="${item.id}"]`),
          `${post.slug} → ${item.id}`,
        ).not.toBeNull()
      }
      unmount()
    }
  })

  it('代码块高亮，并显示语言标签与复制按钮', () => {
    const { container } = renderMarkdown(sample)
    const code = container.querySelector('pre code.hljs')
    expect(code).not.toBeNull()
    expect(code?.querySelector('.hljs-keyword')?.textContent).toBe('const')
    expect(code?.querySelector('.hljs-number')?.textContent).toBe('42')
    const block = container.querySelector('.code-block') as HTMLElement
    expect(within(block).getByText('TypeScript')).toBeInTheDocument()
    expect(within(block).getByRole('button', { name: /复制/ })).toBeInTheDocument()
  })

  it('支持 GFM 表格（外包横向滚动容器）和任务列表', () => {
    const { container } = renderMarkdown(sample)
    expect(container.querySelector('.md-table > table')).not.toBeNull()
    expect(screen.getByRole('columnheader', { name: '阶段' })).toBeInTheDocument()
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes.map((c) => (c as HTMLInputElement).checked)).toEqual([true, false])
  })

  it('站内链接带上部署子路径，外链在新窗口打开', () => {
    renderMarkdown(sample, '/portfolio')
    expect(screen.getByRole('link', { name: '站内链接' })).toHaveAttribute(
      'href',
      '/portfolio/projects/picpick',
    )
    const external = screen.getByRole('link', { name: '外部链接' })
    expect(external).toHaveAttribute('target', '_blank')
    expect(external).toHaveAttribute('rel', 'noopener noreferrer')
    // react-markdown 会对非 ASCII 字符做百分号编码，浏览器跳转锚点时会自动解码
    const anchor = screen.getByRole('link', { name: '锚点' }).getAttribute('href') ?? ''
    expect(decodeURIComponent(anchor)).toBe('#为什么需要-prd')
  })

  it('不渲染原始 HTML，过滤 javascript: 链接', () => {
    const { container } = renderMarkdown(sample)
    expect(container.querySelector('script')).toBeNull()
    expect((window as unknown as { hacked?: boolean }).hacked).toBeUndefined()
    const danger = screen.getByText('危险链接').closest('a')
    expect(danger?.getAttribute('href') ?? '').not.toContain('javascript')
  })
})
