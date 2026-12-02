import { describe, expect, it } from 'vitest'
import {
  backupFileSchema,
  changePasswordSchema,
  messageInputSchema,
  postInputSchema,
  projectInputSchema,
  settingsSchema,
  toFieldErrors,
} from '../schemas'

const validPost = {
  slug: 'my-first-post',
  title: '标题',
  summary: '摘要',
  tags: ['React'],
  cover: { motif: 'waves', palette: 'lagoon' },
  date: '2026-10-09',
  published: true,
  content: '正文',
}

const validProject = {
  slug: 'demo',
  title: '演示项目',
  subtitle: '一句话',
  summary: '简介',
  highlights: ['功能一'],
  tags: ['Vue 3'],
  period: '2026-10',
  repoUrl: '',
  demoUrl: 'https://example.com',
  cover: { motif: 'code', palette: 'abyss' },
  featured: false,
  order: 1,
  content: '',
}

function errorsOf(result: { success: boolean; error?: unknown }) {
  if (result.success) return {}
  return toFieldErrors(result.error as Parameters<typeof toFieldErrors>[0])
}

describe('留言表单校验', () => {
  it('空表单：称呼、邮箱、留言内容都提示必填，主题可以不填', () => {
    const errors = errorsOf(
      messageInputSchema.safeParse({ name: '', email: '', subject: '', content: '' }),
    )
    expect(Object.keys(errors).sort()).toEqual(['content', 'email', 'name'])
    expect(errors.name).toBe('请填写称呼')
    expect(errors.email).toBe('请填写邮箱')
  })

  it('邮箱格式不正确、留言太短时给出具体提示', () => {
    const errors = errorsOf(
      messageInputSchema.safeParse({
        name: '小王',
        email: 'not-an-email',
        subject: '',
        content: '太短了',
      }),
    )
    expect(errors.email).toContain('邮箱格式不正确')
    expect(errors.content).toBe('留言内容至少 10 个字')
  })

  it('合法输入通过，并去掉首尾空格', () => {
    const result = messageInputSchema.parse({
      name: '  小王 ',
      email: ' wang@example.com ',
      subject: '',
      content: '想请教一下海座的座位图是怎么实现的？',
    })
    expect(result.name).toBe('小王')
    expect(result.email).toBe('wang@example.com')
  })

  it('只有空格的内容视为未填写', () => {
    const errors = errorsOf(
      messageInputSchema.safeParse({
        name: '   ',
        email: 'a@b.co',
        subject: '',
        content: '　'.repeat(12),
      }),
    )
    expect(errors.name).toBe('请填写称呼')
  })
})

describe('文章与项目校验', () => {
  it('slug 只能包含小写字母、数字和连字符', () => {
    expect(postInputSchema.safeParse(validPost).success).toBe(true)
    for (const slug of ['My Post', '中文', 'a--b', '-start', 'end-', 'a_b']) {
      expect(errorsOf(postInputSchema.safeParse({ ...validPost, slug })).slug).toBeTruthy()
    }
  })

  it('日期必须是 YYYY-MM-DD，标签不能重复', () => {
    expect(
      errorsOf(postInputSchema.safeParse({ ...validPost, date: '2026/10/09' })).date,
    ).toContain('YYYY-MM-DD')
    expect(
      errorsOf(postInputSchema.safeParse({ ...validPost, tags: ['React', 'react'] })).tags,
    ).toBe('标签不能重复')
  })

  it('链接只允许 http(s)，可以留空', () => {
    expect(projectInputSchema.safeParse(validProject).success).toBe(true)
    expect(
      errorsOf(projectInputSchema.safeParse({ ...validProject, repoUrl: 'javascript:alert(1)' }))
        .repoUrl,
    ).toContain('http')
    expect(
      errorsOf(projectInputSchema.safeParse({ ...validProject, demoUrl: 'ftp://example.com' }))
        .demoUrl,
    ).toBeTruthy()
  })

  it('项目时间必须是 YYYY-MM', () => {
    expect(
      errorsOf(projectInputSchema.safeParse({ ...validProject, period: '2026-13' })).period,
    ).toContain('YYYY-MM')
  })

  it('封面图案和配色必须是预设值', () => {
    const errors = errorsOf(
      projectInputSchema.safeParse({ ...validProject, cover: { motif: 'cat', palette: 'pink' } }),
    )
    expect(errors['cover.motif']).toBe('请选择封面图案')
    expect(errors['cover.palette']).toBe('请选择封面配色')
  })
})

describe('站点设置与密码校验', () => {
  const settings = {
    siteTitle: '站点',
    siteDescription: '',
    accentColor: '#2DD4BF',
    email: '',
    githubUsername: '',
    socialLinks: [],
  }

  it('邮箱、GitHub 用户名可以留空', () => {
    expect(settingsSchema.safeParse(settings).success).toBe(true)
  })

  it('强调色必须是 #RRGGBB，GitHub 用户名格式受限', () => {
    const errors = errorsOf(
      settingsSchema.safeParse({ ...settings, accentColor: 'teal', githubUsername: '-bad-' }),
    )
    expect(errors.accentColor).toContain('#RRGGBB')
    expect(errors.githubUsername).toContain('GitHub')
  })

  it('社交链接需要名称和 http(s) 地址', () => {
    const errors = errorsOf(
      settingsSchema.safeParse({
        ...settings,
        socialLinks: [{ id: 'l1', label: '', url: 'juejin.cn' }],
      }),
    )
    expect(errors['socialLinks.0.label']).toBe('请填写链接名称')
    expect(errors['socialLinks.0.url']).toContain('http')
  })

  it('新密码至少 8 位且包含字母和数字，两次输入一致，不能与当前密码相同', () => {
    expect(
      errorsOf(
        changePasswordSchema.safeParse({ current: 'old', next: 'short1', confirm: 'short1' }),
      ).next,
    ).toBe('新密码至少 8 位')
    expect(
      errorsOf(
        changePasswordSchema.safeParse({ current: 'old', next: 'abcdefgh', confirm: 'abcdefgh' }),
      ).next,
    ).toBe('新密码需要包含数字')
    expect(
      errorsOf(
        changePasswordSchema.safeParse({ current: 'old', next: 'abcd1234', confirm: 'abcd12345' }),
      ).confirm,
    ).toBe('两次输入的新密码不一致')
    expect(
      errorsOf(
        changePasswordSchema.safeParse({
          current: 'abcd1234',
          next: 'abcd1234',
          confirm: 'abcd1234',
        }),
      ).next,
    ).toBe('新密码不能与当前密码相同')
    expect(
      changePasswordSchema.safeParse({
        current: 'Ocean@2026',
        next: 'Deep2026sea',
        confirm: 'Deep2026sea',
      }).success,
    ).toBe(true)
  })
})

describe('备份文件校验', () => {
  it('不是本站导出的文件会被拒绝', () => {
    const errors = errorsOf(
      backupFileSchema.safeParse({
        app: 'other',
        version: 1,
        kind: 'full',
        exportedAt: '2026-10-01T00:00:00Z',
        data: {},
      }),
    )
    expect(errors.app).toBe('这不是本站导出的备份文件')
  })
})
