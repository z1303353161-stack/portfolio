import { useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { ExternalLink, LogOut, Menu, X } from 'lucide-react'
import { api } from '@/api'
import { Avatar } from '@/components/ui/Avatar'
import { useSiteData } from '@/context/site-data'
import { useModalBehavior } from '@/hooks/useModalBehavior'
import { cn } from '@/lib/utils'
import { useAuth } from '../auth/auth-context'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { ADMIN_NAV } from './admin-nav'

function SidebarContent({ unread, onNavigate }: { unread: number; onNavigate?: () => void }) {
  const { profile, settings } = useSiteData()
  const { logout } = useAuth()
  return (
    <div className="flex h-full flex-col">
      <Link to="/admin" onClick={onNavigate} className="flex items-center gap-3 px-5 py-5">
        <Avatar text={profile.avatarText} decorative className="size-9" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-white">
            {settings.siteTitle}
          </span>
          <span className="block text-xs text-haze">后台管理</span>
        </span>
      </Link>
      <nav aria-label="后台导航" className="flex-1 px-3">
        <ul className="space-y-0.5">
          {ADMIN_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-white/[0.07] font-medium text-white before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-accent'
                      : 'text-mist hover:bg-white/[0.04] hover:text-foam',
                  )
                }
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
                {item.to === '/admin/messages' && unread > 0 && (
                  <span className="ml-auto rounded-full bg-coral px-1.5 text-xs font-semibold text-abyss-950">
                    {unread}
                    <span className="sr-only"> 条未读</span>
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="space-y-0.5 border-t border-white/[0.08] p-3">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-mist hover:bg-white/[0.04] hover:text-foam"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          查看网站
          <span className="sr-only">（在新标签页打开）</span>
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-mist hover:bg-white/[0.04] hover:text-foam"
        >
          <LogOut className="size-4" aria-hidden="true" />
          退出登录
        </button>
      </div>
    </div>
  )
}

/** 移动端侧边栏抽屉：Esc 关闭、焦点锁定 */
function MobileDrawer({ unread, onClose }: { unread: number; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null)
  useModalBehavior(panelRef, onClose)
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-abyss-950/70" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="后台导航菜单"
        tabIndex={-1}
        className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-white/10 bg-abyss-900 shadow-2xl outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-5 rounded-lg p-1.5 text-mist hover:bg-white/[0.06] hover:text-foam"
          aria-label="关闭菜单"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <SidebarContent unread={unread} onNavigate={onClose} />
      </div>
    </div>
  )
}

/** 后台布局：左侧导航 + 顶栏 + 内容区，与前台完全独立（没有动态背景，配色更克制） */
export function AdminLayout() {
  const { state, logout } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { data: unread = 0 } = useAdminQuery(
    () => api.messages.list().then((list) => list.filter((m) => !m.read).length),
    { scopes: ['messages'] },
  )
  const username = state.status === 'authenticated' ? state.session.username : ''

  return (
    <div className="min-h-screen bg-abyss-950 text-foam lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-ink"
      >
        跳到主要内容
      </a>
      <aside className="hidden border-r border-white/[0.08] bg-abyss-900 lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent unread={unread} />
      </aside>
      {drawerOpen && <MobileDrawer unread={unread} onClose={() => setDrawerOpen(false)} />}

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.08] bg-abyss-950/90 px-4 backdrop-blur sm:px-6 lg:px-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="-ml-2 rounded-lg p-2 text-foam hover:bg-white/[0.06] lg:hidden"
              aria-label="打开后台导航"
              aria-expanded={drawerOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <span className="text-sm text-mist">后台管理</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-mist sm:inline">
              已登录：<span className="text-foam">{username}</span>
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-mist hover:border-white/30 hover:text-foam"
            >
              <LogOut className="size-4" aria-hidden="true" />
              退出
            </button>
          </div>
        </header>
        <main
          id="admin-main"
          data-admin-ready
          tabIndex={-1}
          className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
