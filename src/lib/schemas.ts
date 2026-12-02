/**
 * zod 校验规则：表单、API 入参、备份导入共用同一套 schema。
 * 错误文案尽量说明「哪里错了、怎么改」。
 */
import { z } from 'zod'
import { COVER_MOTIFS, COVER_PALETTES, SKILL_CATEGORIES } from '@/types'

// 未单独定制文案的校验使用 zod 内置的简体中文错误信息
z.config(z.locales.zhCN())

/** 必填文本：去掉首尾空格后长度在 [min, max] 之间 */
function requiredText(label: string, max: number, min = 1) {
  return z
    .string()
    .trim()
    .min(min, min === 1 ? `请填写${label}` : `${label}至少 ${min} 个字`)
    .max(max, `${label}不超过 ${max} 个字`)
}

/** 选填文本 */
function optionalText(label: string, max: number) {
  return z.string().trim().max(max, `${label}不超过 ${max} 个字`)
}

/** 只允许 http(s) 链接，避免 javascript: 等危险协议 */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const URL_MESSAGE = '请输入以 http:// 或 https:// 开头的完整链接'

export const httpUrlSchema = z.string().trim().refine(isHttpUrl, URL_MESSAGE)
/** 可留空的链接 */
export const optionalUrlSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || isHttpUrl(v), URL_MESSAGE)

export const idSchema = z.string().min(1)

export const slugSchema = z
  .string()
  .trim()
  .min(1, '请填写 slug')
  .max(80, 'slug 不超过 80 个字符')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 只能包含小写字母、数字和连字符，例如 my-first-post')

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, '颜色格式应为 #RRGGBB，例如 #2DD4BF')

export const githubUsernameSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(v),
    'GitHub 用户名只能包含字母、数字和单个连字符，且不能以连字符开头或结尾',
  )

const emailFormat = z.email()
export const emailSchema = z
  .string()
  .trim()
  .min(1, '请填写邮箱')
  .refine((v) => emailFormat.safeParse(v).success, '邮箱格式不正确，例如 name@example.com')

/** 可留空的邮箱（站点设置） */
export const optionalEmailSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || emailFormat.safeParse(v).success,
    '邮箱格式不正确，例如 name@example.com',
  )

export const monthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, '时间格式应为 YYYY-MM，例如 2026-10')

export const dateSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
    '日期格式应为 YYYY-MM-DD，例如 2026-10-09',
  )

export const isoDateTimeSchema = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), '时间格式不正确')

export const coverSchema = z.object({
  motif: z.enum(COVER_MOTIFS, '请选择封面图案'),
  palette: z.enum(COVER_PALETTES, '请选择封面配色'),
})

export const tagsSchema = z
  .array(requiredText('标签', 20))
  .max(10, '标签最多 10 个')
  .refine((tags) => new Set(tags.map((t) => t.toLowerCase())).size === tags.length, '标签不能重复')

/* ---------- 个人信息 ---------- */

export const educationSchema = z.object({
  id: idSchema,
  school: requiredText('学校', 50),
  major: requiredText('专业', 50),
  degree: requiredText('学历', 20),
  period: requiredText('时间', 30),
  description: optionalText('说明', 200),
})

export const timelineItemSchema = z.object({
  id: idSchema,
  date: requiredText('日期', 20),
  title: requiredText('标题', 50),
  description: optionalText('描述', 300),
})

export const profileSchema = z.object({
  name: requiredText('姓名', 20),
  avatarText: requiredText('头像文字', 2),
  title: requiredText('身份', 60),
  tagline: requiredText('一句话介绍', 100),
  bio: requiredText('简介', 2000),
  interests: z.array(requiredText('方向', 20)).max(8, '方向最多 8 个'),
  education: z.array(educationSchema).max(10, '教育背景最多 10 条'),
  timeline: z.array(timelineItemSchema).max(30, '时间线最多 30 条'),
})

/* ---------- 技能 ---------- */

export const skillInputSchema = z.object({
  name: requiredText('技能名称', 30),
  category: z.enum(SKILL_CATEGORIES, '请选择分类'),
  level: z.union(
    [z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)],
    '请选择熟练度',
  ),
  icon: z.string().trim().min(1, '请选择图标'),
  note: optionalText('说明', 60),
})

export const skillSchema = skillInputSchema.extend({
  id: idSchema,
  order: z.number().int(),
})

/* ---------- 项目 ---------- */

export const projectInputSchema = z.object({
  slug: slugSchema,
  title: requiredText('项目名称', 40),
  subtitle: requiredText('一句话定位', 60),
  summary: requiredText('简介', 300),
  highlights: z.array(requiredText('主要功能', 100)).max(8, '主要功能最多 8 条'),
  tags: tagsSchema,
  period: monthSchema,
  repoUrl: optionalUrlSchema,
  demoUrl: optionalUrlSchema,
  cover: coverSchema,
  featured: z.boolean(),
  order: z.number().int('排序必须是整数').min(0, '排序不能小于 0').max(999, '排序不能大于 999'),
  content: z.string().max(50000, '详情不超过 50000 个字'),
})

export const projectSchema = projectInputSchema.extend({
  id: idSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

/* ---------- 博客 ---------- */

export const postInputSchema = z.object({
  slug: slugSchema,
  title: requiredText('标题', 60),
  summary: requiredText('摘要', 200),
  tags: tagsSchema,
  cover: coverSchema,
  date: dateSchema,
  published: z.boolean(),
  content: z.string().trim().min(1, '正文不能为空').max(100000, '正文不超过 100000 个字'),
})

export const postSchema = postInputSchema.extend({
  id: idSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
})

/* ---------- 留言 ---------- */

export const messageInputSchema = z.object({
  name: requiredText('称呼', 30),
  email: emailSchema,
  subject: optionalText('主题', 60),
  content: requiredText('留言内容', 1000, 10),
})

export const messageSchema = messageInputSchema.extend({
  id: idSchema,
  createdAt: isoDateTimeSchema,
  read: z.boolean(),
})

/* ---------- 站点设置 ---------- */

export const socialLinkSchema = z.object({
  id: idSchema,
  label: requiredText('链接名称', 20),
  url: httpUrlSchema,
})

export const settingsSchema = z.object({
  siteTitle: requiredText('站点标题', 40),
  siteDescription: optionalText('站点描述', 160),
  accentColor: hexColorSchema,
  email: optionalEmailSchema,
  githubUsername: githubUsernameSchema,
  socialLinks: z.array(socialLinkSchema).max(8, '社交链接最多 8 个'),
})

/* ---------- 账号 ---------- */

export const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入账号').max(32, '账号不超过 32 个字符'),
  password: z.string().min(1, '请输入密码').max(128, '密码不超过 128 个字符'),
})

export const newPasswordSchema = z
  .string()
  .min(8, '新密码至少 8 位')
  .max(64, '新密码不超过 64 位')
  .regex(/[A-Za-z]/, '新密码需要包含字母')
  .regex(/\d/, '新密码需要包含数字')

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, '请输入当前密码'),
    next: newPasswordSchema,
    confirm: z.string().min(1, '请再次输入新密码'),
  })
  .refine((d) => d.next === d.confirm, { path: ['confirm'], error: '两次输入的新密码不一致' })
  .refine((d) => d.next !== d.current, { path: ['next'], error: '新密码不能与当前密码相同' })

/* ---------- 聚合与备份 ---------- */

export const siteContentSchema = z.object({
  profile: profileSchema,
  skills: z.array(skillSchema),
  projects: z.array(projectSchema),
  posts: z.array(postSchema),
  settings: settingsSchema,
})

export const seedIdsSchema = z.object({
  skills: z.array(z.string()),
  projects: z.array(z.string()),
  posts: z.array(z.string()),
})

export const backupFileSchema = z.object({
  app: z.literal('zyh-portfolio', '这不是本站导出的备份文件'),
  version: z.literal(1, '备份文件版本不受支持'),
  kind: z.enum(['full', 'publishable']),
  exportedAt: isoDateTimeSchema,
  data: siteContentSchema.extend({
    messages: z.array(messageSchema).optional(),
  }),
  seedIds: seedIdsSchema.optional(),
})

/* ---------- 工具 ---------- */

/** 把 zod 错误转成「字段路径 → 第一条错误」的映射，例如 { 'education.0.school': '请填写学校' } */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_form'
    if (!(key in result)) result[key] = issue.message
  }
  return result
}

/** 用于整体提示的一句话：「字段路径：错误」 */
export function describeFirstIssue(error: z.ZodError): string {
  const issue = error.issues[0]
  if (!issue) return '数据格式不正确'
  const path = issue.path.map(String).join('.')
  return path ? `${path}：${issue.message}` : issue.message
}
