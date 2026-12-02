import { Link } from 'react-router'
import Markdown, { type Components } from 'react-markdown'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'
import rehypeHighlightCode from '@/lib/markdown/highlight'
import { cn } from '@/lib/utils'
import { CodeBlock } from './CodeBlock'

/**
 * Markdown 渲染：GFM（表格、任务列表、删除线）+ 标题 id + 代码高亮。
 * react-markdown 默认不渲染原始 HTML、会过滤 javascript: 链接，后台输入的内容也能安全展示。
 */
const components: Components = {
  a({ node: _node, href = '', children, ...rest }) {
    // 站内链接交给路由处理，自动带上部署子路径
    if (href.startsWith('/') && !href.startsWith('//')) {
      return (
        <Link to={href} {...rest}>
          {children}
        </Link>
      )
    }
    if (href.startsWith('#')) {
      return (
        <a href={href} {...rest}>
          {children}
        </a>
      )
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    )
  },
  pre: CodeBlock,
  table({ node: _node, ...rest }) {
    // 宽表格在手机上横向滚动，不撑破页面
    return (
      <div className="md-table" role="region" aria-label="表格（可横向滚动）" tabIndex={0}>
        <table {...rest} />
      </div>
    )
  },
  img({ node: _node, alt = '', ...rest }) {
    return <img alt={alt} loading="lazy" decoding="async" {...rest} />
  },
}

const remarkPlugins = [remarkGfm]
const rehypePlugins = [rehypeSlug, rehypeHighlightCode]

export function MarkdownContent({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('md', className)}>
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {content}
      </Markdown>
    </div>
  )
}
