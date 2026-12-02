import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import {
  ConfirmContext,
  ToastContext,
  type ConfirmFn,
  type ConfirmOptions,
  type ToastApi,
  type ToastTone,
} from './feedback'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

let toastSeed = 0

const toneStyles: Record<ToastTone, string> = {
  success: 'border-accent/40',
  error: 'border-danger/50',
  info: 'border-white/15',
}

const toneIcons: Record<ToastTone, ReactNode> = {
  success: <CircleCheck className="size-5 shrink-0 text-accent" aria-hidden="true" />,
  error: <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden="true" />,
  info: <Info className="size-5 shrink-0 text-mist" aria-hidden="true" />,
}

/** 轻量 toast：右下角堆叠，成功 3.5 秒、失败 6 秒后自动消失，屏幕阅读器通过 aria-live 播报 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    setItems((list) => list.filter((item) => item.id !== id))
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const show = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = ++toastSeed
      setItems((list) => [...list.slice(-3), { id, message, tone }])
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 3500),
      )
    },
    [dismiss],
  )

  useEffect(() => {
    const map = timers.current
    return () => map.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const [api] = useState<ToastApi>(() => ({
    show: (message, tone) => show(message, tone),
    success: (message) => show(message, 'success'),
    error: (message) => show(message, 'error'),
  }))

  return (
    <ToastContext value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-4 sm:w-96 print:hidden"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border bg-abyss-850/95 px-4 py-3 text-sm text-foam shadow-lg shadow-black/30 backdrop-blur',
              toneStyles[item.tone],
            )}
          >
            {toneIcons[item.tone]}
            <p className="min-w-0 flex-1 leading-6">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="-m-1 rounded-md p-1 text-haze hover:text-foam"
              aria-label="关闭提示"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}

/** 二次确认对话框：useConfirm() 返回 Promise<boolean> */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>((next) => {
    // 已有未关闭的确认框时，视为取消
    resolver.current?.(false)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
      setOptions(next)
    })
  }, [])

  const close = useCallback((result: boolean) => {
    resolver.current?.(result)
    resolver.current = null
    setOptions(null)
  }, [])

  return (
    <ConfirmContext value={confirm}>
      {children}
      <Modal
        open={options !== null}
        onClose={() => close(false)}
        title={options?.title ?? ''}
        description={options?.message}
        role="alertdialog"
        size="sm"
        footer={
          <>
            <button
              type="button"
              data-autofocus
              onClick={() => close(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm text-foam hover:bg-white/5"
            >
              {options?.cancelText ?? '取消'}
            </button>
            <button
              type="button"
              onClick={() => close(true)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-semibold',
                options?.danger
                  ? 'bg-danger text-abyss-950 hover:bg-danger/90'
                  : 'bg-accent text-accent-ink hover:bg-accent/90',
              )}
            >
              {options?.confirmText ?? '确定'}
            </button>
          </>
        }
      />
    </ConfirmContext>
  )
}
