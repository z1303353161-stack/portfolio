import { useEffect, useRef, type RefObject } from 'react'
import { getFocusable, trapFocus } from '@/lib/focus'

/**
 * 弹层的通用行为：打开时聚焦（优先 data-autofocus 元素）、Esc 关闭、Tab 锁定在弹层内、
 * 禁止背景滚动；关闭后焦点回到打开前的元素。
 */
export function useModalBehavior(
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const panel = panelRef.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const target =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ?? getFocusable(panel)[0] ?? panel
    target?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      } else if (event.key === 'Tab') {
        trapFocus(event, panel)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [panelRef])
}
