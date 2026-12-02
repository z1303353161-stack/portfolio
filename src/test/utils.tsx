import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { api } from '@/api'
import App from '@/App'
import { loadSiteData } from '@/context/site-data'

export const ADMIN = { username: 'admin', password: 'Ocean@2026' }

/** 以默认账号登录（写接口都需要登录） */
export function loginAsAdmin() {
  return api.auth.login(ADMIN.username, ADMIN.password)
}

/** 在内存路由中渲染整个应用，就像在浏览器里打开 path */
export async function renderApp(path = '/') {
  const initialData = await loadSiteData()
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App initialData={initialData} />
    </MemoryRouter>,
  )
}
