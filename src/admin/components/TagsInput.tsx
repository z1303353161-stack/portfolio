import { useId, useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { inputClass } from '@/components/form/styles'
import { cn } from '@/lib/utils'

/**
 * 标签输入：回车或逗号添加，点 × 删除，输入框为空时按退格删除最后一个。
 * 中文输入法选词时按回车不会误添加（isComposing）。
 */
export function TagsInput({
  label,
  value,
  onChange,
  suggestions = [],
  max = 10,
  error,
  hint = '输入后按回车或逗号添加',
}: {
  label: string
  value: string[]
  onChange: (tags: string[]) => void
  suggestions?: string[]
  max?: number
  error?: string
  hint?: string
}) {
  const id = useId()
  const [draft, setDraft] = useState('')
  const full = value.length >= max

  const add = (raw: string) => {
    const tag = raw
      .trim()
      .replace(/[,，]+$/, '')
      .trim()
    if (!tag || full) return
    if (value.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      setDraft('')
      return
    }
    onChange([...value, tag])
    setDraft('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter' || event.key === ',' || event.key === '，') {
      event.preventDefault()
      add(draft)
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const available = suggestions.filter((s) => !value.includes(s))

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foam">
        {label}
      </label>
      <div
        className={cn(
          inputClass,
          'flex min-h-11 flex-wrap items-center gap-1.5 px-2 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30',
          error && 'border-danger/70',
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-white/[0.08] py-0.5 pl-2 pr-1 text-sm text-foam"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="rounded p-0.5 text-haze hover:bg-white/10 hover:text-foam"
              aria-label={`删除标签 ${tag}`}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={full}
          list={available.length > 0 ? `${id}-list` : undefined}
          onChange={(e) => {
            const text = e.target.value
            // 粘贴「a, b, c」时一次添加多个
            if (/[,，]/.test(text) && !(e.nativeEvent as InputEvent).isComposing) {
              const parts = text.split(/[,，]/)
              const last = parts.pop() ?? ''
              const next = [...value]
              for (const part of parts) {
                const tag = part.trim()
                if (
                  tag &&
                  next.length < max &&
                  !next.some((t) => t.toLowerCase() === tag.toLowerCase())
                ) {
                  next.push(tag)
                }
              }
              onChange(next)
              setDraft(last)
            } else {
              setDraft(text)
            }
          }}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          placeholder={full ? `最多 ${max} 个` : value.length === 0 ? '例如：React' : ''}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
          className="min-w-24 flex-1 bg-transparent px-1 py-1 text-[15px] text-foam outline-none placeholder:text-haze"
        />
      </div>
      {available.length > 0 && (
        <datalist id={`${id}-list`}>
          {available.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-haze">
        {hint}（{value.length}/{max}）
      </p>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
