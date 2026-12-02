import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, subscribe } from '@/api'
import { AuthContext, type AuthState } from './auth-context'

/** 登录状态：启动时用本地 token 向「服务端」校验；其他标签页登录 / 退出时同步 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'checking' })

  useEffect(() => {
    let active = true
    const check = () => {
      api.auth
        .currentSession()
        .then((session) => {
          if (active)
            setState(session ? { status: 'authenticated', session } : { status: 'anonymous' })
        })
        .catch(() => {
          if (active) setState({ status: 'anonymous' })
        })
    }
    check()
    const unsubscribe = subscribe((scope) => {
      if (scope === 'auth' || scope === 'all') check()
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const session = await api.auth.login(username, password)
    setState({ status: 'authenticated', session })
  }, [])

  const logout = useCallback(async () => {
    await api.auth.logout()
    setState({ status: 'anonymous' })
  }, [])

  const expire = useCallback(() => setState({ status: 'anonymous' }), [])

  const value = useMemo(() => ({ state, login, logout, expire }), [state, login, logout, expire])
  return <AuthContext value={value}>{children}</AuthContext>
}
