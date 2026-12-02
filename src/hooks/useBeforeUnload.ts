import { useEffect } from 'react'

/** 有未保存的修改时，关闭或刷新页面前让浏览器弹出确认 */
export function useBeforeUnload(when: boolean): void {
  useEffect(() => {
    if (!when) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      // 旧版浏览器需要设置 returnValue 才会弹出提示
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [when])
}
