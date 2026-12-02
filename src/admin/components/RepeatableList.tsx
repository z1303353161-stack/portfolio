import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useConfirm } from '@/context/feedback'
import { adminButton, iconButtonClass } from './styles'

/**
 * 可增删、可排序的列表编辑器（教育背景、时间线、社交链接）。
 * 删除前二次确认；上移 / 下移按钮在首尾自动禁用。
 */
export function RepeatableList<T extends { id: string }>({
  items,
  onChange,
  createItem,
  renderItem,
  itemTitle,
  addLabel,
  emptyText,
  max,
}: {
  items: T[]
  onChange: (items: T[]) => void
  createItem: () => T
  renderItem: (item: T, index: number, update: (patch: Partial<T>) => void) => ReactNode
  itemTitle: (item: T, index: number) => string
  addLabel: string
  emptyText: string
  max?: number
}) {
  const confirm = useConfirm()

  const update = (index: number, patch: Partial<T>) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)))

  const move = (index: number, offset: -1 | 1) => {
    const next = [...items]
    const [moved] = next.splice(index, 1)
    next.splice(index + offset, 0, moved)
    onChange(next)
  }

  const remove = async (index: number) => {
    const ok = await confirm({
      title: `删除「${itemTitle(items[index], index)}」？`,
      message: '删除后需要点击「保存」才会生效；不保存的话刷新页面即可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (ok) onChange(items.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-white/15 px-4 py-6 text-center text-sm text-haze">
          {emptyText}
        </p>
      )}
      {items.map((item, index) => (
        <div key={item.id} className="rounded-lg border border-white/10 bg-abyss-950/40 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="truncate text-sm font-medium text-mist">
              {index + 1}. {itemTitle(item, index)}
            </p>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                className={iconButtonClass}
                disabled={index === 0}
                onClick={() => move(index, -1)}
                aria-label="上移"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={iconButtonClass}
                disabled={index === items.length - 1}
                onClick={() => move(index, 1)}
                aria-label="下移"
              >
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`${iconButtonClass} hover:text-danger`}
                onClick={() => remove(index)}
                aria-label="删除"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          {renderItem(item, index, (patch) => update(index, patch))}
        </div>
      ))}
      {(max === undefined || items.length < max) && (
        <button
          type="button"
          onClick={() => onChange([...items, createItem()])}
          className={adminButton('subtle', 'sm')}
        >
          <Plus className="size-4" aria-hidden="true" />
          {addLabel}
        </button>
      )}
    </div>
  )
}
