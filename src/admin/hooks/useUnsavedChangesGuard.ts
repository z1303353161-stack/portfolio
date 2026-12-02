import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useConfirm } from '@/context/feedback'
import { useBeforeUnload } from '@/hooks/useBeforeUnload'

/** 路由前缀（与 main.tsx 中 BrowserRouter 的 basename 一致） */
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '')

/**
 * 有未保存的修改时：
 * - 关闭 / 刷新页面：浏览器原生确认（beforeunload）；
 * - 点击站内链接（例如侧边栏）：先弹出确认框，确认后再跳转。
 *
 * 声明式 BrowserRouter 没有 useBlocker，所以在捕获阶段拦截链接点击，
 * 早于 React Router 的 Link 处理函数执行。
 */
export function useUnsavedChangesGuard(dirty: boolean): void {
  const confirm = useConfirm()
  const navigate = useNavigate()
  useBeforeUnload(dirty)

  useEffect(() => {
    if (!dirty) return
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as Element | null)?.closest?.('a[href]')
      if (!(anchor instanceof HTMLAnchorElement)) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return

      event.preventDefault()
      event.stopPropagation()
      const path = url.pathname.startsWith(BASENAME)
        ? url.pathname.slice(BASENAME.length) || '/'
        : url.pathname
      void confirm({
        title: '离开当前页面？',
        message: '有修改还没有保存，离开后这些修改会丢失。',
        confirmText: '离开',
        cancelText: '留在本页',
        danger: true,
      }).then((ok) => {
        if (ok) navigate(`${path}${url.search}${url.hash}`)
      })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [dirty, confirm, navigate])
}
