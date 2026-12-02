import { useEffect } from 'react'
import { useSiteData } from '@/context/site-data'

/** 设置浏览器标签页标题：「页面标题 | 站点标题」 */
export function useDocumentTitle(title?: string, suffix?: string): void {
  const { settings } = useSiteData()
  const tail = suffix ?? settings.siteTitle
  useEffect(() => {
    document.title = title ? `${title} | ${tail}` : tail
  }, [title, tail])
}
