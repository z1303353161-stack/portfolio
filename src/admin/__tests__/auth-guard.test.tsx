import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ADMIN, loginAsAdmin, renderApp } from '@/test/utils'

describe('后台路由守卫与登录', () => {
  it('未登录访问后台页面会跳转到登录页', async () => {
    await renderApp('/admin/posts')
    expect(await screen.findByRole('heading', { name: '登录后台' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '博客管理' })).not.toBeInTheDocument()
  })

  it('密码错误时提示，且不会进入后台', async () => {
    const user = userEvent.setup()
    await renderApp('/admin')
    await user.type(await screen.findByLabelText('账号'), ADMIN.username)
    await user.type(screen.getByLabelText('密码'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: '登录' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('账号或密码错误')
    expect(screen.getByRole('heading', { name: '登录后台' })).toBeInTheDocument()
  })

  it('空表单提交时就地提示', async () => {
    const user = userEvent.setup()
    await renderApp('/admin/login')
    await user.click(await screen.findByRole('button', { name: '登录' }))
    expect(screen.getByLabelText('账号')).toHaveAccessibleDescription('请输入账号')
    expect(screen.getByLabelText('密码')).toHaveAccessibleDescription('请输入密码')
  })

  it('登录成功后回到原来要访问的页面', async () => {
    const user = userEvent.setup()
    await renderApp('/admin/posts')
    await user.type(await screen.findByLabelText('账号'), ADMIN.username)
    await user.type(screen.getByLabelText('密码'), ADMIN.password)
    await user.click(screen.getByRole('button', { name: '登录' }))
    expect(await screen.findByRole('heading', { name: '博客管理' })).toBeInTheDocument()
  })

  it('已登录时访问登录页直接进入仪表盘；退出后回到登录页', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/login')
    expect(await screen.findByRole('heading', { name: '仪表盘' })).toBeInTheDocument()
    const sidebar = screen.getByRole('navigation', { name: '后台导航' })
    expect(within(sidebar).getByRole('link', { name: '项目' })).toHaveAttribute(
      'href',
      '/admin/projects',
    )

    await user.click(screen.getByRole('button', { name: '退出' }))
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: '登录后台' })).toBeInTheDocument(),
    )
  })

  it('后台中删除前需要二次确认，取消则不删除', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/projects')
    await screen.findByRole('heading', { name: '项目管理' })
    await user.click(screen.getByRole('button', { name: '删除 拾图 PicPick' }))
    const dialog = await screen.findByRole('alertdialog', { name: '删除项目「拾图 PicPick」？' })
    expect(dialog).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '取消' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '拾图 PicPick' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '删除 拾图 PicPick' }))
    await user.click(await screen.findByRole('button', { name: '删除项目' }))
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: '拾图 PicPick' })).not.toBeInTheDocument(),
    )
    expect(await screen.findByText('已删除「拾图 PicPick」')).toBeInTheDocument()
  })
})
