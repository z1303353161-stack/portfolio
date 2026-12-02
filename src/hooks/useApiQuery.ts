import { useCallback, useEffect, useRef, useState } from 'react'
import { subscribe, type DataScope } from '@/api'

interface QueryState<T> {
  data: T | undefined
  error: unknown
  loading: boolean
}

/**
 * 读取接口数据，并在相关数据变更（含其他标签页）时自动刷新。
 * key 变化（例如路由参数）时重新请求；在新数据返回之前不会返回旧 key 的数据，
 * 避免「新建 → 跳转到编辑页」时短暂显示上一页的数据。
 */
export function useApiQuery<T>(
  fetcher: () => Promise<T>,
  options: { scopes: DataScope[]; key?: string },
): QueryState<T> & { reload: () => void } {
  const key = options.key ?? ''
  const [state, setState] = useState<{ key: string; data: T | undefined; error: unknown }>({
    key,
    data: undefined,
    error: null,
  })
  const [version, setVersion] = useState(0)
  const fetcherRef = useRef(fetcher)
  const scopeKey = options.scopes.join(',')

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let active = true
    fetcherRef.current().then(
      (data) => {
        if (active) setState({ key, data, error: null })
      },
      (error: unknown) => {
        if (active) setState((current) => ({ ...current, key, error }))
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
  const fresh = state.key === key
  return {
    data: fresh ? state.data : undefined,
    error: fresh ? state.error : null,
    loading: !fresh || (state.data === undefined && !state.error),
    reload,
  }
}
