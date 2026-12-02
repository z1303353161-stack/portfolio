import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery'

/**
 * 路由切换时的滚动行为：
 * - 带 #锚点：平滑滚动到对应元素（懒加载页面的内容可能稍后才出现，短暂重试）；
 * - 切换到新页面：回到顶部；
 * - 只改了查询参数（例如博客筛选）：保持当前位置。
 */
export function ScrollManager() {
  const { pathname, search, hash, key } = useLocation()
  const reducedMotion = usePrefersReducedMotion()
  const previous = useRef<{ pathname: string; search: string; key: string } | null>(null)

  useEffect(() => {
    const prev = previous.current
    previous.current = { pathname, search, key }
    const firstRender = prev === null

    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      let tries = 0
      let timer = 0
      const attempt = () => {
        const element = document.getElementById(id)
        if (element) {
          element.scrollIntoView({
            behavior: firstRender || reducedMotion ? 'instant' : 'smooth',
            block: 'start',
          })
          return
        }
        if (tries++ < 20) timer = window.setTimeout(attempt, 50)
      }
      attempt()
      return () => window.clearTimeout(timer)
    }

    if (firstRender) return
    const pathChanged = prev.pathname !== pathname
    // 再次点击当前页面的链接（例如在首页点 Logo）：平滑回到顶部
    const sameUrlAgain = prev.key !== key && prev.pathname === pathname && prev.search === search
    if (pathChanged || sameUrlAgain) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: sameUrlAgain && !reducedMotion ? 'smooth' : 'instant',
      })
    }
  }, [pathname, search, hash, key, reducedMotion])

  return null
}
