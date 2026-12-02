/** 焦点管理：弹窗打开时把 Tab 限制在弹窗内部 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function getFocusable(container: HTMLElement | null): HTMLElement[] {
  if (!container) return []
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true',
  )
}

export function trapFocus(event: KeyboardEvent, container: HTMLElement | null): void {
  const nodes = getFocusable(container)
  if (nodes.length === 0) {
    event.preventDefault()
    return
  }
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  const active = document.activeElement
  if (event.shiftKey && (active === first || !container?.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !container?.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}

/** 表单校验失败后，把焦点移到第一个出错的字段（等 React 把错误状态渲染出来再聚焦） */
export function focusFirstInvalid(container: ParentNode = document): void {
  requestAnimationFrame(() =>
    container.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
  )
}
