import { useDeferredValue, useId, useRef, useState, type KeyboardEvent } from 'react'
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  SquareCode,
  Table,
  type LucideIcon,
} from 'lucide-react'
import { MarkdownContent } from '@/components/markdown/MarkdownContent'
import { inputClass } from '@/components/form/styles'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { readingMinutes, wordCount } from '@/lib/markdown/reading-time'
import { cn } from '@/lib/utils'
import { applyCommand, type MarkdownCommand } from './markdown-actions'

const TOOLS: Array<{
  command: MarkdownCommand
  label: string
  icon: LucideIcon
  shortcut?: string
}> = [
  { command: 'h2', label: '二级标题', icon: Heading2 },
  { command: 'h3', label: '三级标题', icon: Heading3 },
  { command: 'bold', label: '加粗', icon: Bold, shortcut: 'B' },
  { command: 'italic', label: '斜体', icon: Italic, shortcut: 'I' },
  { command: 'code', label: '行内代码', icon: Code },
  { command: 'codeblock', label: '代码块', icon: SquareCode },
  { command: 'link', label: '链接', icon: LinkIcon, shortcut: 'K' },
  { command: 'ul', label: '无序列表', icon: List },
  { command: 'ol', label: '有序列表', icon: ListOrdered },
  { command: 'quote', label: '引用', icon: Quote },
  { command: 'table', label: '表格', icon: Table },
]

type Mode = 'split' | 'edit' | 'preview'

/**
 * Markdown 编辑器：工具栏 + 文本框 + 实时预览。
 * 宽屏默认左右分屏；窄屏在「编辑 / 预览」之间切换。预览用 useDeferredValue，长文输入也不卡顿。
 */
export function MarkdownEditor({
  label,
  value,
  onChange,
  error,
  rows = 20,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  rows?: number
}) {
  const id = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [mode, setMode] = useState<Mode>('split')
  const wide = useMediaQuery('(min-width: 1024px)')
  const deferred = useDeferredValue(value)
  const effectiveMode: Mode = !wide && mode === 'split' ? 'edit' : mode
  const modes: Array<{ value: Mode; label: string }> = wide
    ? [
        { value: 'split', label: '分屏' },
        { value: 'edit', label: '编辑' },
        { value: 'preview', label: '预览' },
      ]
    : [
        { value: 'edit', label: '编辑' },
        { value: 'preview', label: '预览' },
      ]

  const run = (command: MarkdownCommand) => {
    const el = textareaRef.current
    if (!el) return
    const result = applyCommand(command, value, el.selectionStart, el.selectionEnd)
    onChange(result.text)
    // 等 React 更新完文本框内容后再恢复选区
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(result.selectionStart, result.selectionEnd)
    })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.metaKey || event.ctrlKey)) return
    const tool = TOOLS.find(
      (t) => t.shortcut && t.shortcut.toLowerCase() === event.key.toLowerCase(),
    )
    if (tool) {
      event.preventDefault()
      run(tool.command)
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-end justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foam">
          {label}
        </label>
        <div
          role="group"
          aria-label="编辑器视图"
          className="inline-flex rounded-lg border border-white/15 p-0.5"
        >
          {modes.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={effectiveMode === item.value}
              onClick={() => setMode(item.value)}
              className={cn(
                'rounded-md px-3 py-1 text-xs transition-colors',
                effectiveMode === item.value
                  ? 'bg-white/10 text-foam'
                  : 'text-mist hover:text-foam',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={cn(
          'overflow-hidden rounded-lg border bg-abyss-950/60',
          error ? 'border-danger/70' : 'border-white/15',
        )}
      >
        {effectiveMode !== 'preview' && (
          <div
            role="toolbar"
            aria-label="Markdown 格式"
            aria-controls={id}
            className="flex flex-wrap gap-0.5 border-b border-white/10 px-1.5 py-1"
          >
            {TOOLS.map((tool) => (
              <button
                key={tool.command}
                type="button"
                onClick={() => run(tool.command)}
                title={tool.shortcut ? `${tool.label}（Ctrl/⌘ + ${tool.shortcut}）` : tool.label}
                aria-label={tool.label}
                className="inline-flex size-8 items-center justify-center rounded-md text-mist hover:bg-white/[0.08] hover:text-foam"
              >
                <tool.icon className="size-4" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        <div
          className={cn(effectiveMode === 'split' && 'grid grid-cols-2 divide-x divide-white/10')}
        >
          <textarea
            ref={textareaRef}
            id={id}
            value={value}
            rows={rows}
            hidden={effectiveMode === 'preview'}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-stats${error ? ` ${id}-error` : ''}`}
            className={cn(
              inputClass,
              'min-h-[24rem] resize-y rounded-none border-0 bg-transparent font-mono text-sm leading-7 focus:ring-0',
            )}
          />
          {effectiveMode !== 'edit' && (
            <div
              role="region"
              aria-label="Markdown 预览"
              className="relative max-h-[70vh] min-h-[24rem] overflow-y-auto px-5 py-4"
            >
              {deferred.trim() ? (
                <MarkdownContent content={deferred} />
              ) : (
                <p className="text-sm text-haze">在左侧输入 Markdown，这里会实时显示效果。</p>
              )}
            </div>
          )}
        </div>
      </div>
      <p id={`${id}-stats`} className="mt-1.5 text-xs text-haze">
        {wordCount(value)} 字，预计阅读 {readingMinutes(value)} 分钟。支持 GFM
        表格、任务列表和代码高亮。
      </p>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
