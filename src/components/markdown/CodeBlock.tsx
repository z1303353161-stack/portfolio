import { useRef, useState, type ComponentProps } from 'react'
import { Check, Copy } from 'lucide-react'
import type { ExtraProps } from 'react-markdown'
import type { Element } from 'hast'
import { getLanguage } from '@/lib/markdown/highlight'
import { copyText } from '@/lib/utils'

const LANGUAGE_NAMES: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TSX',
  typescript: 'TypeScript',
  js: 'JavaScript',
  jsx: 'JSX',
  javascript: 'JavaScript',
  json: 'JSON',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  css: 'CSS',
  html: 'HTML',
  xml: 'XML',
  vue: 'Vue',
  python: 'Python',
  py: 'Python',
  yaml: 'YAML',
  yml: 'YAML',
  markdown: 'Markdown',
  md: 'Markdown',
  diff: 'Diff',
  sql: 'SQL',
  text: '文本',
}

/** 代码块：顶部显示语言与「复制」按钮 */
export function CodeBlock({ node, children, ...rest }: ComponentProps<'pre'> & ExtraProps) {
  const preRef = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)
  const code = node?.children.find((child): child is Element => child.type === 'element')
  const language = code ? getLanguage(code) : undefined
  const languageName = language ? (LANGUAGE_NAMES[language] ?? language) : '代码'

  const onCopy = async () => {
    const ok = await copyText(preRef.current?.textContent ?? '')
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="code-block">
      <div className="code-block__bar">
        <span>{languageName}</span>
        <button type="button" onClick={onCopy} className="code-block__copy">
          {copied ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {copied ? '已复制' : '复制'}
          <span className="sr-only">{languageName}代码</span>
        </button>
      </div>
      {/* 代码过长时横向滚动，tabIndex 让键盘用户也能聚焦后用方向键滚动 */}
      <pre ref={preRef} tabIndex={0} {...rest}>
        {children}
      </pre>
    </div>
  )
}
