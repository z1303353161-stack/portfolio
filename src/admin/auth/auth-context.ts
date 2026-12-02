import { createContext, useContext } from 'react'
import type { AuthSession } from '@/types'

export type AuthState =
  | { status: 'checking' }
  | { status: 'authenticated'; session: AuthSession }
  | { status: 'anonymous' }

export interface AuthContextValue {
  state: AuthState
  login(username: string, password: string): Promise<void>
  logout(): Promise<void>
  /** 接口返回「登录已过期」时调用，路由守卫会跳转到登录页 */
  expire(): void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return value
}
