import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { loadSiteData } from './context/site-data'
import { applyAccentColor } from './lib/theme'
import './index.css'

/** 路由前缀与 Vite 的 base 保持一致（GitHub Pages 项目站点部署在 /<仓库名>/ 下） */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

async function bootstrap() {
  const root = createRoot(document.getElementById('root')!)
  try {
    // 先读出站点数据再渲染，首屏不会出现「加载中」闪烁
    const initialData = await loadSiteData()
    // 在第一次渲染前就应用保存的强调色，避免先闪一下默认颜色
    applyAccentColor(initialData.settings.accentColor)
    root.render(
      <StrictMode>
        <BrowserRouter basename={basename}>
          <App initialData={initialData} />
        </BrowserRouter>
      </StrictMode>,
    )
  } catch (error) {
    console.error('[bootstrap] 站点数据加载失败', error)
    root.render(
      <div style={{ padding: '4rem 1.5rem', maxWidth: 560, margin: '0 auto', lineHeight: 1.8 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>网站数据加载失败</h1>
        <p style={{ color: '#A9C1D3', marginTop: 12 }}>
          可能是浏览器存储空间已满或被禁用。可以刷新重试；如果仍然失败，请在浏览器设置中清除本站数据。
        </p>
      </div>,
    )
  }
}

void bootstrap()
