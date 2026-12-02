import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { PageLoader } from '@/components/ui/PageLoader'
import { ConfirmProvider, ToastProvider } from '@/context/FeedbackProvider'
import type { SiteData } from '@/context/site-data'
import { SiteDataProvider } from '@/context/SiteDataProvider'
import BlogPage from '@/pages/BlogPage'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import ProjectsPage from '@/pages/ProjectsPage'

// 详情页依赖 Markdown 渲染与代码高亮，按需加载，首页不需要下载这部分代码
const ProjectDetailPage = lazy(() => import('@/pages/ProjectDetailPage'))
const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'))
const ResumePage = lazy(() => import('@/pages/ResumePage'))
// 后台单独打包：只有访问 /admin 时才下载
const AdminApp = lazy(() => import('@/admin/AdminApp'))

export default function App({ initialData }: { initialData: SiteData }) {
  return (
    <SiteDataProvider initialData={initialData}>
      <ToastProvider>
        <ConfirmProvider>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<HomePage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/:slug" element={<ProjectDetailPage />} />
              <Route path="blog" element={<BlogPage />} />
              <Route path="blog/:slug" element={<PostDetailPage />} />
              <Route path="resume" element={<ResumePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route
              path="admin/*"
              element={
                <Suspense
                  fallback={
                    <div className="min-h-screen bg-abyss-950">
                      <PageLoader label="正在加载后台" />
                    </div>
                  }
                >
                  <AdminApp />
                </Suspense>
              }
            />
          </Routes>
        </ConfirmProvider>
      </ToastProvider>
    </SiteDataProvider>
  )
}
