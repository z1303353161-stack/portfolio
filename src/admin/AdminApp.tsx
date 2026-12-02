import { Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth } from './auth/RequireAuth'
import { AdminLayout } from './layout/AdminLayout'
import AdminNotFoundPage from './pages/AdminNotFoundPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import MessagesPage from './pages/MessagesPage'
import PostEditorPage from './pages/PostEditorPage'
import PostListPage from './pages/PostListPage'
import ProfilePage from './pages/ProfilePage'
import ProjectEditorPage from './pages/ProjectEditorPage'
import ProjectListPage from './pages/ProjectListPage'
import SettingsPage from './pages/SettingsPage'
import SkillsPage from './pages/SkillsPage'

/**
 * 后台入口：挂在 /admin/* 下，整个后台是一个独立的懒加载包，前台访客不会下载。
 * 登录页不经过守卫，其余页面都在 RequireAuth 之内。
 */
export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="projects" element={<ProjectListPage />} />
            <Route path="projects/new" element={<ProjectEditorPage />} />
            <Route path="projects/:id/edit" element={<ProjectEditorPage />} />
            <Route path="posts" element={<PostListPage />} />
            <Route path="posts/new" element={<PostEditorPage />} />
            <Route path="posts/:id/edit" element={<PostEditorPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<AdminNotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
