import { useEffect } from 'react'

/** 后台页面标题：「页面 | 后台管理」 */
export function useAdminTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} | 后台管理`
  }, [title])
}
