import { describe, expect, it } from 'vitest'
import { api } from '@/api'
import { toPostInput } from '@/lib/entities'
import { ADMIN, loginAsAdmin } from '@/test/utils'
import { readMeta } from '../db'

const message = {
  name: '访客',
  email: 'guest@example.com',
  subject: '',
  content: '一条用于测试备份的留言内容。',
}

describe('导出', () => {
  it('完整备份包含全部内容、草稿和留言，不包含账号信息', async () => {
    await api.messages.create(message)
    await loginAsAdmin()
    const [post] = await api.posts.list()
    await api.posts.update(post.id, { ...toPostInput(post), published: false })

    const backup = await api.backup.exportAll()
    expect(backup).toMatchObject({ app: 'zyh-portfolio', version: 1, kind: 'full' })
    expect(backup.data.posts).toHaveLength(4)
    expect(backup.data.messages).toHaveLength(1)
    expect(backup.seedIds?.posts).toHaveLength(4)
    const text = JSON.stringify(backup)
    expect(text).not.toContain('passwordHash')
    expect(text).not.toContain('tokenHash')
  })

  it('发布内容不含留言和草稿', async () => {
    await api.messages.create(message)
    await loginAsAdmin()
    const [post] = await api.posts.list()
    await api.posts.update(post.id, { ...toPostInput(post), published: false })

    const publishable = await api.backup.exportPublishable()
    expect(publishable.kind).toBe('publishable')
    expect(publishable.data.messages).toBeUndefined()
    expect(publishable.data.posts).toHaveLength(3)
    expect(publishable.data.posts.every((p) => p.published)).toBe(true)
  })

  it('未登录不能导出', async () => {
    await expect(api.backup.exportAll()).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
  })
})

describe('导入', () => {
  it('导出 → 恢复默认 → 导入，数据完整还原', async () => {
    await api.messages.create(message)
    await loginAsAdmin()
    await api.profile.update({ ...(await api.profile.get()), tagline: '备份前的介绍' })
    await api.posts.remove('post-electron-reader-progress')
    const backup = await api.backup.exportAll()

    await api.backup.resetToDefaults()
    expect((await api.profile.get()).tagline).not.toBe('备份前的介绍')
    expect(await api.posts.list()).toHaveLength(4)
    expect(await api.messages.list()).toHaveLength(0)

    const result = await api.backup.importAll(JSON.parse(JSON.stringify(backup)))
    expect(result.kind).toBe('full')
    expect((await api.profile.get()).tagline).toBe('备份前的介绍')
    expect(await api.posts.list()).toHaveLength(3)
    expect(await api.messages.list()).toHaveLength(1)
    // 导入视为后台修改，之后仓库默认内容更新不会覆盖它
    expect(Object.values(readMeta().dirty).every(Boolean)).toBe(true)
  })

  it('格式不对的文件不会写入任何数据', async () => {
    await loginAsAdmin()
    const before = await api.backup.exportAll()
    const broken = { ...before, data: { ...before.data, posts: [{ title: '缺字段' }] } }
    await expect(api.backup.importAll(broken)).rejects.toMatchObject({ code: 'VALIDATION' })
    await expect(api.backup.importAll('随便一段文字')).rejects.toMatchObject({ code: 'VALIDATION' })
    expect(await api.posts.list()).toHaveLength(4)
  })

  it('导入「发布内容」不会清空现有留言', async () => {
    await api.messages.create(message)
    await loginAsAdmin()
    const publishable = await api.backup.exportPublishable()
    await api.backup.importAll(publishable)
    expect(await api.messages.list()).toHaveLength(1)
  })
})

describe('恢复默认数据', () => {
  it('内容回到默认值、留言清空，账号密码不受影响', async () => {
    await api.messages.create(message)
    await loginAsAdmin()
    await api.auth.changePassword(ADMIN.password, 'Deep2026sea')
    await api.projects.remove('project-picpick')

    await api.backup.resetToDefaults()
    expect(await api.projects.list()).toHaveLength(5)
    expect(await api.messages.list()).toHaveLength(0)
    expect(readMeta().dirty.projects).toBe(false)

    await api.auth.logout()
    await expect(api.auth.login(ADMIN.username, 'Deep2026sea')).resolves.toBeTruthy()
  })
})
