import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/utils'

/** 主内容区里的文章标题（排除页脚等区域的 h2） */
const titles = () =>
  within(screen.getByRole('main'))
    .getAllByRole('heading', { level: 2 })
    .map((h) => h.textContent)

describe('博客列表', () => {
  it('显示全部已发布文章，含日期、阅读时长和标签', async () => {
    await renderApp('/blog')
    expect(screen.getByRole('heading', { level: 1, name: '博客' })).toBeInTheDocument()
    expect(titles()).toHaveLength(4)
    expect(screen.getByText('共 4 篇文章')).toBeInTheDocument()
    expect(screen.getAllByText(/约 \d+ 分钟读完/)).toHaveLength(4)
  })

  it('按标签筛选、按关键词搜索，并能清除筛选', async () => {
    const user = userEvent.setup()
    await renderApp('/blog')
    const filters = screen.getByRole('group', { name: '按标签筛选' })
    await user.click(within(filters).getByRole('button', { name: /Electron/ }))
    expect(within(filters).getByRole('button', { name: /Electron/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(titles()).toEqual(['Electron 阅读器的阅读进度保存与恢复设计'])

    await user.click(within(filters).getByRole('button', { name: /全部/ }))
    await user.type(screen.getByRole('searchbox', { name: '搜索文章' }), 'host_permissions')
    expect(titles()).toEqual(['Chrome MV3 扩展里把跨域图片转成 PNG 的几种做法'])

    await user.type(screen.getByRole('searchbox', { name: '搜索文章' }), '不存在的关键词')
    expect(screen.getByText('没有找到相关文章')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '清除筛选' }))
    expect(titles()).toHaveLength(4)
  })

  it('从链接带入的筛选条件生效（例如文章详情页的标签链接）', async () => {
    await renderApp('/blog?tag=%E9%83%A8%E7%BD%B2')
    expect(titles()).toEqual(['第一次把静态网站部署到 GitHub Pages'])
  })
})

describe('文章详情', () => {
  it('渲染正文、目录与上一篇 / 下一篇', async () => {
    await renderApp('/blog/mv3-cross-origin-image-to-png')
    expect(await screen.findByRole('heading', { level: 1, name: /Chrome MV3/ })).toBeInTheDocument()
    const tocs = screen.getAllByRole('navigation', { name: '文章目录' })
    expect(
      within(tocs[0]).getByRole('link', { name: '方案二：在扩展页面里 fetch，再交给 Canvas' }),
    ).toHaveAttribute('href', '#方案二在扩展页面里-fetch再交给-canvas')
    const nav = screen.getByRole('navigation', { name: '上一篇和下一篇' })
    expect(within(nav).getByRole('link', { name: /上一篇/ })).toHaveTextContent(
      '用 PRD + TECH_DESIGN + AGENTS.md 驱动 AI 编程',
    )
    expect(within(nav).getByRole('link', { name: /下一篇/ })).toHaveTextContent(
      'Electron 阅读器的阅读进度保存与恢复设计',
    )
  })

  it('不存在的文章显示 404 内容', async () => {
    await renderApp('/blog/no-such-post')
    expect(
      await screen.findByRole('heading', { level: 1, name: '没有找到这篇文章' }),
    ).toBeInTheDocument()
  })
})
