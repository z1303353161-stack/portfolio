import { describe, expect, it, vi } from 'vitest'
import { api } from '@/api'
import { buildSeed, getSeed, overrideSeedForTests } from '@/data/seed'
import { loginAsAdmin } from '@/test/utils'
import type { Post, SiteContent } from '@/types'
import { readMeta, resetDbCacheForTests } from '../db'
import { STORAGE_PREFIX } from '../storage'

const key = (name: string) => `${STORAGE_PREFIX}${name}`

function extraPost(slug: string): Post {
  return {
    id: `post-${slug}`,
    slug,
    title: `新文章 ${slug}`,
    summary: '新增的 Markdown 文件',
    tags: ['测试'],
    cover: { motif: 'waves', palette: 'lagoon' },
    date: '2026-11-20',
    published: true,
    content: '## 新内容\n\n正文',
    createdAt: '2026-11-20T01:00:00.000Z',
    updatedAt: '2026-11-20T01:00:00.000Z',
  }
}

/** 模拟「仓库默认内容更新后重新部署」：替换种子并清空本次页面的校验缓存 */
function redeployWith(content: SiteContent) {
  overrideSeedForTests(content)
  resetDbCacheForTests()
}

describe('本地数据库初始化', () => {
  it('第一次访问时写入全部默认内容和元数据', async () => {
    expect(localStorage.getItem(key('posts'))).toBeNull()
    const posts = await api.posts.list()
    expect(posts).toHaveLength(4)
    for (const name of ['profile', 'skills', 'projects', 'posts', 'settings', 'messages', 'meta']) {
      expect(localStorage.getItem(key(name))).not.toBeNull()
    }
    const meta = readMeta()
    expect(meta.dirty).toEqual({
      profile: false,
      skills: false,
      projects: false,
      posts: false,
      settings: false,
    })
    expect(meta.seededIds.posts).toHaveLength(4)
  })

  it('默认内容按日期倒序返回，项目按排序字段返回', async () => {
    const posts = await api.posts.list()
    expect(posts.map((p) => p.date)).toEqual([...posts.map((p) => p.date)].sort().reverse())
    const projects = await api.projects.list()
    expect(projects.map((p) => p.slug)).toEqual([
      'picpick',
      'bookisle',
      'seaseat',
      'ai-nocode-todo',
      'mcp-travel-assistant',
    ])
  })

  it('某个集合的数据损坏时只重置这个集合', async () => {
    await api.posts.list()
    await loginAsAdmin()
    await api.settings.update({ ...(await api.settings.get()), siteTitle: '改过的标题' })
    localStorage.setItem(key('posts'), '{这不是 JSON')
    resetDbCacheForTests()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(await api.posts.list()).toHaveLength(4)
    expect((await api.settings.get()).siteTitle).toBe('改过的标题')
    expect(warn).toHaveBeenCalled()
  })

  it('返回值是副本，修改返回值不会影响存储', async () => {
    const profile = await api.profile.get()
    profile.name = '被修改'
    expect((await api.profile.get()).name).toBe('赵颖涵')
  })
})

describe('默认内容更新后的同步', () => {
  it('访客浏览器（没在后台改过）：新增的 Markdown 文章自动出现', async () => {
    expect(await api.posts.list()).toHaveLength(4)
    const seed = getSeed().content
    redeployWith({ ...seed, posts: [...seed.posts, extraPost('new-note')] })
    const posts = await api.posts.list()
    expect(posts).toHaveLength(5)
    expect(posts[0].slug).toBe('new-note')
    expect(readMeta().pendingSeedUpdate).toEqual([])
  })

  it('站长浏览器（改过文章）：保留本地修改，只追加新条目，已删除的不会复活', async () => {
    await loginAsAdmin()
    const [first, second] = await api.posts.list()
    const { id: _id, createdAt: _c, updatedAt: _u, ...input } = first
    await api.posts.update(first.id, { ...input, title: '我改过的标题' })
    await api.posts.remove(second.id)

    const seed = getSeed().content
    redeployWith({ ...seed, posts: [...seed.posts, extraPost('new-note')] })

    const posts = await api.posts.list()
    const titles = posts.map((p) => p.title)
    expect(titles).toContain('我改过的标题')
    expect(titles).toContain('新文章 new-note')
    expect(posts.some((p) => p.id === second.id)).toBe(false)
    expect(posts).toHaveLength(4)
    expect(readMeta().pendingSeedUpdate).toEqual(['posts'])
  })

  it('站点设置改过时不被覆盖，没改过的集合照常更新', async () => {
    await loginAsAdmin()
    await api.settings.update({ ...(await api.settings.get()), email: 'me@example.com' })
    const seed = getSeed().content
    redeployWith({
      ...seed,
      settings: { ...seed.settings, siteTitle: '新的默认标题' },
      profile: { ...seed.profile, tagline: '新的一句话介绍' },
    })
    expect((await api.settings.get()).email).toBe('me@example.com')
    expect((await api.settings.get()).siteTitle).toBe(seed.settings.siteTitle)
    expect((await api.profile.get()).tagline).toBe('新的一句话介绍')
    expect(readMeta().pendingSeedUpdate).toEqual(['settings'])
  })
})

describe('发布内容（published-content.json）', () => {
  it('作为默认内容使用，并追加导出之后才新增的 Markdown，已删除的不恢复', () => {
    const base = buildSeed(undefined)
    const [kept, deleted] = base.posts
    const published = {
      app: 'zyh-portfolio',
      version: 1,
      kind: 'publishable',
      exportedAt: '2026-11-01T00:00:00.000Z',
      data: {
        ...base,
        posts: [{ ...kept, title: '发布版标题' }],
        profile: { ...base.profile, tagline: '发布版介绍' },
      },
      seedIds: {
        skills: base.skills.map((s) => s.id),
        projects: base.projects.map((p) => p.id),
        posts: [kept.id, deleted.id],
      },
    }
    const seed = buildSeed(published)
    expect(seed.profile.tagline).toBe('发布版介绍')
    expect(seed.posts.find((p) => p.id === kept.id)?.title).toBe('发布版标题')
    expect(seed.posts.some((p) => p.id === deleted.id)).toBe(false)
    // 另外两篇在导出时「不认识」，视为之后新增的 Markdown，会被追加
    expect(seed.posts).toHaveLength(3)
  })

  it('格式不正确时忽略并使用仓库内容', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(buildSeed({ app: 'other' }).posts).toHaveLength(4)
    expect(warn).toHaveBeenCalled()
  })
})
