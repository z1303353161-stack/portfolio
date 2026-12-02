import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useModalBehavior } from '@/hooks/useModalBehavior'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  role?: 'dialog' | 'alertdialog'
  size?: 'sm' | 'md' | 'lg'
}

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
}

/**
 * 无依赖的模态框：Esc 关闭、焦点锁定在弹窗内、关闭后焦点回到触发元素、打开时禁止页面滚动。
 * 打开时优先聚焦带 data-autofocus 的元素。
 */
export function Modal({ open, ...rest }: ModalProps) {
  if (!open) return null
  return createPortal(<ModalPanel {...rest} />, document.body)
}

function ModalPanel({
  onClose,
  title,
  description,
  children,
  footer,
  role = 'dialog',
  size = 'md',
}: Omit<ModalProps, 'open'>) {
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  useModalBehavior(panelRef, onClose)

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center">
      {/* 遮罩：点击关闭；键盘用户通过 Esc 或「取消」按钮关闭 */}
      <div
        className="absolute inset-0 bg-abyss-950/75 backdrop-blur-sm"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-abyss-850 shadow-2xl shadow-black/40 outline-none',
          sizes[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-white">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1.5 text-sm leading-6 text-mist">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 rounded-lg p-1.5 text-haze hover:bg-white/5 hover:text-foam"
            aria-label="关闭"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children && (
          <div className="relative min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
        )}
        {footer && (
          <div className={cn('flex flex-wrap justify-end gap-3 px-6 pb-5', !children && 'pt-5')}>
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
