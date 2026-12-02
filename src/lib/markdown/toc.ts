/**
 * 从 Markdown 提取目录（TOC）。
 *
 * 渲染端用 rehype-slug 给标题生成 id，它内部使用 github-slugger，并且对文档里「所有」标题按顺序去重计数。
 * 这里用同样的 slugger、同样的顺序对所有标题生成 id，再筛选出 h2/h3，
 * 这样目录里的锚点和页面上的标题 id 一定一致（测试中有专门校验）。
 */
import GithubSlugger from 'github-slugger'
import type { Heading, Root } from 'mdast'
import { toString } from 'mdast-util-to-string'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

export interface TocItem {
  id: string
  text: string
  depth: number
}

const parser = unified().use(remarkParse).use(remarkGfm)

export function extractToc(
  markdown: string,
  options: { minDepth?: number; maxDepth?: number } = {},
): TocItem[] {
  const { minDepth = 2, maxDepth = 3 } = options
  const tree = parser.parse(markdown) as Root
  const slugger = new GithubSlugger()
  const items: TocItem[] = []

  visit(tree, 'heading', (node: Heading) => {
    // 与 hast-util-to-string 保持一致：图片不计入标题文字
    const text = toString(node, { includeImageAlt: false })
    const id = slugger.slug(text)
    if (node.depth >= minDepth && node.depth <= maxDepth) {
      items.push({ id, text: text.trim(), depth: node.depth })
    }
  })
  return items
}
