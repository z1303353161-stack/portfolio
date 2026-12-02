import {
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  NotebookPen,
  Settings,
  UserRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

export interface AdminNavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

export const ADMIN_NAV: AdminNavItem[] = [
  { label: '仪表盘', to: '/admin', icon: LayoutDashboard, end: true },
  { label: '个人信息', to: '/admin/profile', icon: UserRound },
  { label: '技能', to: '/admin/skills', icon: Wrench },
  { label: '项目', to: '/admin/projects', icon: FolderKanban },
  { label: '博客', to: '/admin/posts', icon: NotebookPen },
  { label: '留言', to: '/admin/messages', icon: MessageSquare },
  { label: '站点设置', to: '/admin/settings', icon: Settings },
]
