import { useCallback, useEffect, useRef, useState } from 'react'
import { subscribe, type DataScope } from '@/api'

interface QueryState<T> {
  data: T | undefined
  error: unknown
  loading: boolean
}

/**
 * 读取接口数据，并在相关数据变更（含其他标签页）时自动刷新。
 * key 变化（例如路由参数）时重新请求。
 */
export function useApiQuery<T>(
  fetcher: () => Promise<T>,
  options: { scopes: DataScope[]; key?: string },
): QueryState<T> & { reload: () => void } {
  const [state, setState] = useState<QueryState<T>>({ data: undefined, error: null, loading: true })
  const [version, setVersion] = useState(0)
  const fetcherRef = useRef(fetcher)
  const scopeKey = options.scopes.join(',')
  const key = options.key ?? ''

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let active = true
    fetcherRef.current().then(
      (data) => {
        if (active) setState({ data, error: null, loading: false })
      },
      (error: unknown) => {
        if (active) setState((current) => ({ ...current, error, loading: false }))
      },
    )
    return () => {
      active = false
    }
  }, [version, key])

  useEffect(() => {
    const scopes = scopeKey.split(',')
    return subscribe((scope) => {
      if (scope === 'all' || scopes.includes(scope)) setVersion((v) => v + 1)
    })
  }, [scopeKey])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { ...state, reload }
}
