import { useEffect } from 'react'
import { isApiError, type DataScope } from '@/api'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useAuth } from '../auth/auth-context'

/** 后台读取数据：在 useApiQuery 基础上，遇到「登录已过期」自动回到登录页 */
export function useAdminQuery<T>(
  fetcher: () => Promise<T>,
  options: { scopes: DataScope[]; key?: string },
) {
  const query = useApiQuery(fetcher, options)
  const { expire } = useAuth()
  const unauthorized = isApiError(query.error) && query.error.code === 'UNAUTHORIZED'

  useEffect(() => {
    if (unauthorized) expire()
  }, [unauthorized, expire])

  return query
}
