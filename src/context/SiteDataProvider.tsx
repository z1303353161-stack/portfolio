import { useEffect, useState, type ReactNode } from 'react'
import { subscribe } from '@/api'
import { applyAccentColor } from '@/lib/theme'
import { loadSiteData, SiteDataContext, type SiteData } from './site-data'

/**
 * 站点数据提供者：首屏数据在 main.tsx 中预加载后传入，避免闪烁；
 * 之后监听 API 的变更事件（含其他标签页），后台修改后前台立即更新。
 */
export function SiteDataProvider({
  initialData,
  children,
}: {
  initialData: SiteData
  children: ReactNode
}) {
  const [data, setData] = useState(initialData)

  useEffect(() => {
    let cancelled = false
    const unsubscribe = subscribe((scope) => {
      if (scope === 'auth' || scope === 'messages') return
      loadSiteData()
        .then((next) => {
          if (!cancelled) setData(next)
        })
        .catch((error: unknown) => console.warn('[site-data] 重新加载失败', error))
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const accent = data.settings.accentColor
  useEffect(() => {
    applyAccentColor(accent)
  }, [accent])

  return <SiteDataContext value={data}>{children}</SiteDataContext>
}
