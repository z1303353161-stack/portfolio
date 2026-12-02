import { Navigate, Outlet, useLocation } from 'react-router'
import { PageLoader } from '@/components/ui/PageLoader'
import { useAuth } from './auth-context'

/** 路由守卫：未登录时跳转到登录页，并记住原来要去的页面，登录后回到那里 */
export function RequireAuth() {
  const { state } = useAuth()
  const location = useLocation()

  if (state.status === 'checking') {
    return (
      <div className="min-h-screen bg-abyss-950">
        <PageLoader label="正在验证登录状态" />
      </div>
    )
  }
  if (state.status === 'anonymous') {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }
  return <Outlet />
}
