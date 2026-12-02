import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { api } from '@/api'
import { loginAsAdmin, renderApp } from '@/test/utils'

describe('后台编辑器', () => {
  it('新建文章：校验失败就地提示 → 填写后保存草稿 → 跳到编辑页，前台看不到草稿', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/posts/new')
    await screen.findByRole('heading', { name: '写文章' })

    await user.click(screen.getByRole('button', { name: '保存草稿' }))
    const title = screen.getByRole('textbox', { name: /^标题/ })
    expect(title).toHaveAttribute('aria-invalid', 'true')
    expect(title).toHaveFocus()
    expect(await screen.findByText('有字段没有填写正确，请检查标红的地方')).toBeInTheDocument()

    await user.type(title, 'Hello Deep Sea')
    // 英文标题自动生成 slug
    expect(screen.getByRole('textbox', { name: /slug/ })).toHaveValue('hello-deep-sea')
    await user.type(screen.getByRole('textbox', { name: /摘要/ }), '第一篇在后台写的文章')
    await user.click(screen.getByRole('button', { name: '保存草稿' }))

    expect(
      await screen.findByRole('heading', { name: '编辑文章：Hello Deep Sea' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('没有找到这篇文章')).not.toBeInTheDocument()
    const all = await api.posts.list({ includeDrafts: true })
    expect(all.find((p) => p.slug === 'hello-deep-sea')).toMatchObject({ published: false })
    expect((await api.posts.list()).some((p) => p.slug === 'hello-deep-sea')).toBe(false)
  })

  it('Markdown 编辑器：工具栏插入语法，预览实时更新', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/posts/post-first-deploy-to-github-pages/edit')
    await screen.findByRole('heading', { name: /编辑文章/ })

    const editor = screen.getByRole('textbox', { name: '正文（Markdown）' }) as HTMLTextAreaElement
    await user.clear(editor)
    await user.type(editor, '这是重点')
    editor.setSelectionRange(2, 4)
    await user.click(
      within(screen.getByRole('toolbar', { name: 'Markdown 格式' })).getByRole('button', {
        name: '加粗',
      }),
    )
    expect(editor).toHaveValue('这是**重点**')
    // 窄屏（测试环境）下在「编辑 / 预览」之间切换
    await user.click(
      within(screen.getByRole('group', { name: '编辑器视图' })).getByRole('button', {
        name: '预览',
      }),
    )
    const preview = screen.getByRole('region', { name: 'Markdown 预览' })
    await waitFor(() => expect(within(preview).getByText('重点').tagName).toBe('STRONG'))
  })

  it('新建项目后跳到编辑页，不会闪现「没有找到这个项目」', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/projects/new')
    await screen.findByRole('heading', { name: '新建项目' })
    await user.type(screen.getByRole('textbox', { name: /项目名称/ }), 'Portfolio Site')
    await user.type(screen.getByRole('textbox', { name: /一句话定位/ }), '个人作品集网站')
    await user.type(
      screen.getByRole('textbox', { name: /^简介/ }),
      'React + TypeScript 的前台展示与后台管理。',
    )
    await user.click(screen.getByRole('button', { name: '创建项目' }))

    expect(
      await screen.findByRole('heading', { name: '编辑项目：Portfolio Site' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('没有找到这个项目')).not.toBeInTheDocument()
    expect(await api.projects.getBySlug('portfolio-site')).not.toBeNull()
  })

  it('站点设置：修改强调色后立即应用到页面', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/settings')
    await screen.findByRole('heading', { name: '站点设置' })
    await user.click(screen.getByRole('radio', { name: '浅海蓝' }))
    expect(screen.getByText(/作为文字时对比度/)).toHaveTextContent('达到 AA')
    await user.click(screen.getByRole('button', { name: '保存设置' }))
    await waitFor(() =>
      expect(document.documentElement.style.getPropertyValue('--color-accent')).toBe('#38BDF8'),
    )
    expect((await api.settings.get()).accentColor).toBe('#38BDF8')
  })

  it('技能：通过弹窗新增技能，出现在对应分类中', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/skills')
    await screen.findByRole('heading', { name: '技能管理' })
    await user.click(screen.getByRole('button', { name: '新增技能' }))
    const dialog = await screen.findByRole('dialog', { name: '新增技能' })
    await user.type(within(dialog).getByRole('textbox', { name: /技能名称/ }), 'Docker')
    await user.selectOptions(within(dialog).getByRole('combobox', { name: '分类' }), 'tools')
    await user.click(within(dialog).getByRole('radio', { name: '1 了解' }))
    await user.click(screen.getByRole('button', { name: '添加技能' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const skills = await api.skills.list()
    expect(skills.find((s) => s.name === 'Docker')).toMatchObject({ category: 'tools', level: 1 })
  })

  it('有未保存的修改时点击侧边栏会先确认，可以选择留在本页', async () => {
    const user = userEvent.setup()
    await loginAsAdmin()
    await renderApp('/admin/profile')
    await screen.findByRole('heading', { name: '个人信息' })
    const sidebar = screen.getByRole('navigation', { name: '后台导航' })

    // 没有修改时直接跳转
    await user.click(within(sidebar).getByRole('link', { name: '技能' }))
    expect(await screen.findByRole('heading', { name: '技能管理' })).toBeInTheDocument()

    await user.click(within(sidebar).getByRole('link', { name: '个人信息' }))
    await screen.findByRole('heading', { name: '个人信息' })
    await user.type(screen.getByRole('textbox', { name: /一句话介绍/ }), '（修改）')
    await user.click(within(sidebar).getByRole('link', { name: '技能' }))
    expect(await screen.findByRole('alertdialog', { name: '离开当前页面？' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '留在本页' }))
    expect(screen.getByRole('heading', { name: '个人信息' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /一句话介绍/ })).toHaveValue(
      '正在学习 Web 全栈开发，对 AI 辅助编程感兴趣。（修改）',
    )

    await user.click(within(sidebar).getByRole('link', { name: '技能' }))
    await user.click(await screen.findByRole('button', { name: '离开' }))
    expect(await screen.findByRole('heading', { name: '技能管理' })).toBeInTheDocument()
  })
})
