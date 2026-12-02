import { describe, expect, it } from 'vitest'
import { parseFrontmatter } from '../markdown/frontmatter'
import { countWords, readingMinutes } from '../markdown/reading-time'
import { extractToc } from '../markdown/toc'

describe('frontmatter 解析', () => {
  it('支持字符串、数字、布尔值、行内数组和块状数组', () => {
    const { data, content } = parseFrontmatter(
      [
        '---',
        'title: 用 PRD 驱动 AI 编程',
        'quoted: "带引号, 含逗号"',
        'order: 3',
        'published: false',
        'tags: [AI 编程, "a, b", Claude Code]',
        'highlights:',
        '  - 第一条',
        '  - "第二条"',
        'repoUrl: ""',
        '---',
        '',
        '## 正文',
      ].join('\n'),
    )
    expect(data).toEqual({
      title: '用 PRD 驱动 AI 编程',
      quoted: '带引号, 含逗号',
      order: 3,
      published: false,
      tags: ['AI 编程', 'a, b', 'Claude Code'],
      highlights: ['第一条', '第二条'],
      repoUrl: '',
    })
    expect(content).toBe('## 正文')
  })

  it('兼容 Windows 换行和 BOM；没有 frontmatter 时原样返回正文', () => {
    const { data } = parseFrontmatter('\uFEFF---\r\ntitle: 标题\r\n---\r\n正文')
    expect(data.title).toBe('标题')
    expect(parseFrontmatter('# 只有正文')).toEqual({ data: {}, content: '# 只有正文' })
  })
})

describe('目录提取', () => {
  const markdown = [
    '# 文章标题',
    '## 为什么需要 PRD',
    '正文',
    '### 写清楚 `TECH_DESIGN`',
    '## 为什么需要 PRD',
    '#### 四级标题不进目录',
    '```md',
    '## 代码块里的标题会被忽略',
    '```',
    '## Setup & Deploy!',
  ].join('\n')

  it('只提取 h2 / h3，并忽略代码块中的 #', () => {
    expect(extractToc(markdown).map((item) => [item.depth, item.text])).toEqual([
      [2, '为什么需要 PRD'],
      [3, '写清楚 TECH_DESIGN'],
      [2, '为什么需要 PRD'],
      [2, 'Setup & Deploy!'],
    ])
  })

  it('id 规则与 rehype-slug（github-slugger）一致：中文保留、标点去掉、重复标题加序号', () => {
    expect(extractToc(markdown).map((item) => item.id)).toEqual([
      '为什么需要-prd',
      '写清楚-tech_design',
      '为什么需要-prd-1',
      'setup--deploy',
    ])
  })
})

describe('阅读时长', () => {
  it('中文按 400 字 / 分钟、英文按 200 词 / 分钟估算，至少 1 分钟', () => {
    expect(countWords('你好 world, hello')).toEqual({ cjk: 2, latin: 2 })
    expect(readingMinutes('短文')).toBe(1)
    expect(readingMinutes('字'.repeat(1200))).toBe(3)
    expect(readingMinutes('word '.repeat(450))).toBe(3)
  })
})
