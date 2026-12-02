import { Link } from 'react-router'
import { EmptyState } from '@/components/ui/EmptyState'
import { adminButton } from '../components/styles'
import { useAdminTitle } from '../hooks/useAdminTitle'

export default function AdminNotFoundPage() {
  useAdminTitle('页面不存在')
  return (
    <>
      <h1 className="sr-only">页面不存在</h1>
      <EmptyState
        title="后台没有这个页面"
        description="地址可能写错了，可以回到仪表盘重新进入。"
        action={
          <Link to="/admin" className={adminButton()}>
            回到仪表盘
          </Link>
        }
      />
    </>
  )
}
