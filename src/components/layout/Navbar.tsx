import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Menu, X } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Container } from '@/components/ui/Container'
import { useSiteData } from '@/context/site-data'
import { useScrollSpy } from '@/hooks/useScrollSpy'
import { cn } from '@/lib/utils'
import { HOME_SECTIONS, NAV_ITEMS, type NavItem } from './nav-items'

/** 吸顶毛玻璃导航；移动端为汉堡菜单（Esc / 点击链接 / 点击遮罩关闭） */
export function Navbar() {
  const { profile } = useSiteData()
  const location = useLocation()
  const isHome = location.pathname === '/'
  const activeSection = useScrollSpy(isHome ? HOME_SECTIONS : [], 160)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const desktop = window.matchMedia?.('(min-width: 1024px)')
    const onDesktop = () => desktop?.matches && setOpen(false)
    document.addEventListener('keydown', onKeyDown)
    desktop?.addEventListener('change', onDesktop)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      desktop?.removeEventListener('change', onDesktop)
    }
  }, [open])

  const isActive = (item: NavItem) => {
    if (isHome) return item.section !== undefined && item.section === (activeSection ?? 'hero')
    return item.match !== undefined && location.pathname.startsWith(item.match)
  }

  const linkClass = (item: NavItem, mobile = false) =>
    cn(
      'relative rounded-full transition-colors',
      mobile ? 'block px-4 py-3 text-base' : 'px-3 py-1.5 text-sm',
      isActive(item) ? 'text-white' : 'text-mist hover:text-foam',
      isActive(item) && (mobile ? 'bg-white/[0.06]' : 'bg-white/[0.07]'),
    )

  return (
    <>
      {open && (
        // 遮罩：点击关闭菜单；键盘用户可用 Esc 或菜单按钮关闭。
        // 放在 header 外面，因为 header 的 backdrop-filter 会让 fixed 子元素相对 header 定位
        <div
          className="fixed inset-0 z-40 bg-abyss-950/60 lg:hidden"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}
      <header
        className={cn(
          'sticky top-0 z-50 border-b transition-colors duration-300 print:hidden',
          scrolled || open ? 'glass border-white/10' : 'border-transparent',
        )}
      >
        <Container className="flex h-16 items-center justify-between gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full pr-2 text-foam"
            onClick={() => setOpen(false)}
          >
            <Avatar text={profile.avatarText} decorative className="size-8" />
            <span className="text-base font-semibold tracking-wide">{profile.name}</span>
            <span className="sr-only">，返回首页</span>
          </Link>

          <nav aria-label="主导航" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className={linkClass(item)}
                    aria-current={isActive(item) ? (isHome ? 'location' : 'page') : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            className="-mr-2 inline-flex size-10 items-center justify-center rounded-full text-foam hover:bg-white/[0.06] lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
            <span className="sr-only">{open ? '关闭菜单' : '打开菜单'}</span>
          </button>
        </Container>

        {open && (
          <nav
            id="mobile-menu"
            aria-label="主导航"
            className="absolute inset-x-0 top-full border-y border-white/10 bg-abyss-900/95 shadow-xl shadow-black/30 lg:hidden"
          >
            <Container className="py-3">
              <ul className="grid grid-cols-1 gap-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className={linkClass(item, true)}
                      aria-current={isActive(item) ? (isHome ? 'location' : 'page') : undefined}
                      onClick={() => setOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Container>
          </nav>
        )}
      </header>
    </>
  )
}
