import { describe, expect, it, vi } from 'vitest'
import { api, ApiError, subscribe } from '@/api'
import { toPostInput, toProjectInput } from '@/lib/entities'
import { loginAsAdmin } from '@/test/utils'
import type { PostInput, ProjectInput, SkillInput } from '@/types'
import { MAX_MESSAGES } from '../messages'

const newPost: PostInput = {
  slug: 'hello-ocean',
  title: '你好，深海',
  summary: '一篇测试文章',
  tags: ['测试'],
  cover: { motif: 'waves', palette: 'kelp' },
  date: '2026-12-01',
  published: false,
  content: '## 第一节\n\n内容',
}

const newProject: ProjectInput = {
  slug: 'portfolio',
  title: '个人作品集',
  subtitle: '本站',
  summary: 'React + TypeScript',
  highlights: ['前台展示', '后台管理'],
  tags: ['React'],
  period: '2026-12',
  repoUrl: '',
  demoUrl: '',
  cover: { motif: 'code', palette: 'abyss' },
  featured: false,
  order: 0,
  content: '',
}

async function expectApiError(promise: Promise<unknown>, code: ApiError['code']) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).code).toBe(code)
  return error as ApiError
}

describe('写接口需要登录', () => {
  it('未登录时创建、修改、删除都返回 UNAUTHORIZED', async () => {
    await expectApiError(api.posts.create(newPost), 'UNAUTHORIZED')
    await expectApiError(api.projects.remove('project-picpick'), 'UNAUTHORIZED')
    await expectApiError(api.profile.update(await api.profile.get()), 'UNAUTHORIZED')
    await expectApiError(api.messages.list(), 'UNAUTHORIZED')
    expect(await api.projects.list()).toHaveLength(5)
  })
})

describe('博客接口', () => {
  it('新建草稿：前台列表看不到，后台列表能看到', async () => {
    await loginAsAdmin()
    const post = await api.posts.create(newPost)
    expect(post.id).toMatch(/^post-/)
    expect(await api.posts.list()).toHaveLength(4)
    expect(await api.posts.list({ includeDrafts: true })).toHaveLength(5)
    expect(await api.posts.getBySlug('hello-ocean')).toBeNull()
    expect(await api.posts.getBySlug('hello-ocean', { includeDrafts: true })).not.toBeNull()
  })

  it('发布后出现在前台，更新时间会变化', async () => {
    await loginAsAdmin()
    const draft = await api.posts.create(newPost)
    await new Promise((resolve) => setTimeout(resolve, 5))
    const published = await api.posts.update(draft.id, { ...toPostInput(draft), published: true })
    expect(published.updatedAt > draft.updatedAt).toBe(true)
    expect((await api.posts.list())[0].slug).toBe('hello-ocean')
  })

  it('slug 重复返回 CONFLICT，并给出字段错误', async () => {
    await loginAsAdmin()
    const error = await expectApiError(
      api.posts.create({ ...newPost, slug: 'prd-tech-design-agents-md' }),
      'CONFLICT',
    )
    expect(error.fieldErrors.slug).toBeTruthy()
  })

  it('入参不合法返回 VALIDATION', async () => {
    await loginAsAdmin()
    const error = await expectApiError(
      api.posts.create({ ...newPost, title: '', slug: 'Bad Slug' }),
      'VALIDATION',
    )
    expect(Object.keys(error.fieldErrors).sort()).toEqual(['slug', 'title'])
  })

  it('删除后不存在；删除不存在的文章返回 NOT_FOUND', async () => {
    await loginAsAdmin()
    await api.posts.remove('post-first-deploy-to-github-pages')
    expect(await api.posts.getBySlug('first-deploy-to-github-pages')).toBeNull()
    await expectApiError(api.posts.remove('post-first-deploy-to-github-pages'), 'NOT_FOUND')
  })

  it('写入后广播变更事件', async () => {
    await loginAsAdmin()
    const listener = vi.fn()
    const unsubscribe = subscribe(listener)
    await api.posts.create(newPost)
    unsubscribe()
    expect(listener).toHaveBeenCalledWith('posts')
  })
})

describe('项目接口', () => {
  it('增删改查与排序', async () => {
    await loginAsAdmin()
    const created = await api.projects.create(newProject)
    expect((await api.projects.list())[0].id).toBe(created.id)
    const updated = await api.projects.update(created.id, {
      ...toProjectInput(created),
      order: 99,
      repoUrl: 'https://github.com/example/portfolio',
    })
    expect(updated.repoUrl).toBe('https://github.com/example/portfolio')
    expect((await api.projects.list()).at(-1)?.id).toBe(created.id)
    expect(await api.projects.getBySlug('portfolio')).not.toBeNull()
    await api.projects.remove(created.id)
    await expectApiError(api.projects.get(created.id), 'NOT_FOUND')
  })

  it('仓库链接只接受 http(s)', async () => {
    await loginAsAdmin()
    const error = await expectApiError(
      api.projects.create({ ...newProject, repoUrl: 'javascript:alert(1)' }),
      'VALIDATION',
    )
    expect(error.fieldErrors.repoUrl).toContain('http')
  })
})

describe('技能接口', () => {
  const skill: SkillInput = {
    name: 'Docker',
    category: 'tools',
    level: 1,
    icon: 'terminal',
    note: '',
  }

  it('新增的技能排在分类末尾，可以上移 / 下移', async () => {
    await loginAsAdmin()
    const created = await api.skills.create(skill)
    let tools = (await api.skills.list()).filter((s) => s.category === 'tools')
    expect(tools.at(-1)?.id).toBe(created.id)

    await api.skills.move(created.id, 'up')
    tools = (await api.skills.list()).filter((s) => s.category === 'tools')
    expect(tools.at(-2)?.id).toBe(created.id)

    await api.skills.move(created.id, 'down')
    tools = (await api.skills.list()).filter((s) => s.category === 'tools')
    expect(tools.at(-1)?.id).toBe(created.id)
  })

  it('修改分类后排到新分类末尾；删除后不再出现', async () => {
    await loginAsAdmin()
    const created = await api.skills.create(skill)
    await api.skills.update(created.id, { ...skill, category: 'backend' })
    const backend = (await api.skills.list()).filter((s) => s.category === 'backend')
    expect(backend.at(-1)?.id).toBe(created.id)
    await api.skills.remove(created.id)
    expect((await api.skills.list()).some((s) => s.id === created.id)).toBe(false)
  })
})

describe('留言接口', () => {
  const message = {
    name: '访客',
    email: 'guest@example.com',
    subject: '',
    content: '你好，想交流一下 Electron 的问题。',
  }

  it('访客无需登录即可留言；后台可查看、标记已读、删除、清空', async () => {
    const created = await api.messages.create(message)
    expect(created.read).toBe(false)
    await loginAsAdmin()
    expect(await api.messages.list()).toHaveLength(1)
    await api.messages.setRead(created.id, true)
    expect((await api.messages.list())[0].read).toBe(true)
    await api.messages.create({ ...message, name: '第二位' })
    await api.messages.markAllRead()
    expect((await api.messages.list()).every((m) => m.read)).toBe(true)
    await api.messages.remove(created.id)
    expect(await api.messages.list()).toHaveLength(1)
    await api.messages.clear()
    expect(await api.messages.list()).toHaveLength(0)
  })

  it(`最多保留 ${MAX_MESSAGES} 条，最新的在前`, async () => {
    for (let i = 0; i < MAX_MESSAGES + 3; i++) {
      await api.messages.create({ ...message, name: `访客${i}` })
    }
    await loginAsAdmin()
    const list = await api.messages.list()
    expect(list).toHaveLength(MAX_MESSAGES)
    expect(list[0].name).toBe(`访客${MAX_MESSAGES + 2}`)
  })

  it('非法留言被拒绝', async () => {
    await expectApiError(api.messages.create({ ...message, email: 'bad' }), 'VALIDATION')
  })
})

describe('个人信息与站点设置', () => {
  it('更新后读取到新值，非法值被拒绝', async () => {
    await loginAsAdmin()
    const profile = await api.profile.get()
    await api.profile.update({ ...profile, tagline: '新的一句话' })
    expect((await api.profile.get()).tagline).toBe('新的一句话')

    const settings = await api.settings.get()
    await api.settings.update({ ...settings, githubUsername: 'octocat', accentColor: '#38BDF8' })
    expect(await api.settings.get()).toMatchObject({
      githubUsername: 'octocat',
      accentColor: '#38BDF8',
    })
    await expectApiError(api.settings.update({ ...settings, accentColor: 'blue' }), 'VALIDATION')
  })
})
