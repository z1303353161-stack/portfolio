import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { OceanBackground } from '@/components/effects/OceanBackground'
import { PageLoader } from '@/components/ui/PageLoader'
import { Footer } from './Footer'
import { Navbar } from './Navbar'
import { ScrollManager } from './ScrollManager'

/** 前台布局：跳转链接 + 深海背景 + 导航 + 内容 + 页脚 */
export function SiteLayout() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-ink"
      >
        跳到主要内容
      </a>
      <OceanBackground />
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <ScrollManager />
    </>
  )
}
