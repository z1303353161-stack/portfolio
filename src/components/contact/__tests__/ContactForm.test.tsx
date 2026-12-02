import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { api } from '@/api'
import { loginAsAdmin, renderApp } from '@/test/utils'

async function openContact() {
  await renderApp('/#contact')
  return screen.getByRole('form', { name: '留言表单' })
}

describe('联系表单', () => {
  it('空表单提交：三个必填字段报错并关联到输入框，焦点移到第一个错误字段', async () => {
    const user = userEvent.setup()
    await openContact()
    await user.click(screen.getByRole('button', { name: '提交留言' }))

    const name = screen.getByRole('textbox', { name: /称呼/ })
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('请填写称呼')
    expect(screen.getByRole('textbox', { name: /邮箱/ })).toHaveAccessibleDescription('请填写邮箱')
    expect(screen.getByRole('textbox', { name: /留言内容/ })).toHaveAccessibleDescription(
      /留言内容至少 10 个字/,
    )
    expect(name).toHaveFocus()
  })

  it('修改字段后对应错误立即消失；邮箱格式错误有具体提示', async () => {
    const user = userEvent.setup()
    await openContact()
    await user.click(screen.getByRole('button', { name: '提交留言' }))
    await user.type(screen.getByRole('textbox', { name: /称呼/ }), '小王')
    expect(screen.getByRole('textbox', { name: /称呼/ })).not.toHaveAttribute('aria-invalid')

    await user.type(screen.getByRole('textbox', { name: /邮箱/ }), 'wang@')
    await user.click(screen.getByRole('button', { name: '提交留言' }))
    expect(screen.getByRole('textbox', { name: /邮箱/ })).toHaveAccessibleDescription(
      /邮箱格式不正确/,
    )
  })

  it('提交成功：显示成功反馈，留言保存到后台', async () => {
    const user = userEvent.setup()
    await openContact()
    await user.type(screen.getByRole('textbox', { name: /称呼/ }), '小王')
    await user.type(screen.getByRole('textbox', { name: /邮箱/ }), 'wang@example.com')
    await user.type(
      screen.getByRole('textbox', { name: /留言内容/ }),
      '你好，想了解一下海座 SeaSeat 的实现。',
    )
    await user.click(screen.getByRole('button', { name: '提交留言' }))

    expect(await screen.findByText('留言已提交')).toBeInTheDocument()
    // 站点没有配置邮箱时，提示留言保存在后台
    expect(screen.getByText(/站长会在后台「留言」中查看/)).toBeInTheDocument()

    await loginAsAdmin()
    const messages = await api.messages.list()
    expect(messages).toHaveLength(1)
    expect(messages[0]).toMatchObject({ name: '小王', email: 'wang@example.com', read: false })

    await user.click(screen.getByRole('button', { name: '再写一条' }))
    expect(screen.getByRole('textbox', { name: /称呼/ })).toHaveValue('')
  })

  it('配置了邮箱时生成 mailto 邮件，并提供手动打开的链接', async () => {
    await loginAsAdmin()
    await api.settings.update({ ...(await api.settings.get()), email: 'owner@example.com' })
    await api.auth.logout()

    const user = userEvent.setup()
    await openContact()
    expect(screen.getAllByRole('link', { name: 'owner@example.com' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: '复制邮箱' })).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: /称呼/ }), '小李')
    await user.type(screen.getByRole('textbox', { name: /邮箱/ }), 'li@example.com')
    await user.type(screen.getByRole('textbox', { name: /主题/ }), '交流')
    await user.type(
      screen.getByRole('textbox', { name: /留言内容/ }),
      '你好，这是一条测试留言内容。',
    )
    await user.click(screen.getByRole('button', { name: '提交留言' }))

    const manual = await screen.findByRole('link', { name: '手动打开邮件' })
    expect(manual.getAttribute('href')).toMatch(
      /^mailto:owner@example\.com\?subject=%E4%BA%A4%E6%B5%81&body=/,
    )
  })

  it('保存失败时显示错误信息，表单内容保留', async () => {
    const user = userEvent.setup()
    await openContact()
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.endsWith('messages')) throw new DOMException('QuotaExceededError')
      return original.call(this, key, value)
    }
    try {
      await user.type(screen.getByRole('textbox', { name: /称呼/ }), '小王')
      await user.type(screen.getByRole('textbox', { name: /邮箱/ }), 'wang@example.com')
      await user.type(
        screen.getByRole('textbox', { name: /留言内容/ }),
        '这条留言会因为存储已满而保存失败。',
      )
      await user.click(screen.getByRole('button', { name: '提交留言' }))
      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('存储空间不足'))
      expect(screen.getByRole('textbox', { name: /称呼/ })).toHaveValue('小王')
    } finally {
      Storage.prototype.setItem = original
    }
  })
})
