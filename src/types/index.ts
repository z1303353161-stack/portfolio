/**
 * 全站共用的数据类型。
 * 前台展示、后台管理与 API 层都从这里引用，保证「前后台数据类型一致」，以后换真实后端也只需对齐这一份定义。
 */

export type ID = string
/** ISO 8601 时间字符串，例如 2026-10-09T00:00:00.000Z */
export type ISODateTime = string

/* ---------- 封面（由代码生成的 SVG 图案 + 渐变，不使用外部图片） ---------- */

export const COVER_MOTIFS = [
  'frame',
  'book',
  'seats',
  'checklist',
  'route',
  'docs',
  'code',
  'globe',
  'waves',
] as const
export type CoverMotif = (typeof COVER_MOTIFS)[number]

export const COVER_PALETTES = ['lagoon', 'reef', 'kelp', 'abyss', 'sunlit', 'glacier'] as const
export type CoverPalette = (typeof COVER_PALETTES)[number]

export interface Cover {
  motif: CoverMotif
  palette: CoverPalette
}

/* ---------- 个人信息 ---------- */

export interface Education {
  id: ID
  school: string
  major: string
  /** 学历 / 阶段，例如「本科」 */
  degree: string
  /** 时间段，例如「2023 级 · 在读」 */
  period: string
  description: string
}

export interface TimelineItem {
  id: ID
  /** 展示用日期，例如「2026.10」 */
  date: string
  title: string
  description: string
}

export interface Profile {
  name: string
  /** 头像中显示的文字，默认取姓氏 */
  avatarText: string
  /** 身份，例如「计算机科学与技术（拔尖实验班）本科生」 */
  title: string
  /** 一句话介绍 */
  tagline: string
  /** 简介，空行分段 */
  bio: string
  /** 方向 / 兴趣 */
  interests: string[]
  education: Education[]
  timeline: TimelineItem[]
}

/* ---------- 技能 ---------- */

export const SKILL_CATEGORIES = ['language', 'frontend', 'backend', 'tools'] as const
export type SkillCategory = (typeof SKILL_CATEGORIES)[number]

/** 熟练度：1 了解、2 入门、3 熟悉、4 熟练、5 精通 */
export type SkillLevel = 1 | 2 | 3 | 4 | 5

export interface Skill {
  id: ID
  name: string
  category: SkillCategory
  level: SkillLevel
  /** 图标键，见 src/components/ui/TechIcon.tsx */
  icon: string
  /** 简短说明，例如「海座 SeaSeat 的后端」 */
  note: string
  /** 同一分类内的排序，越小越靠前 */
  order: number
}

/* ---------- 项目 ---------- */

export interface Project {
  id: ID
  slug: string
  title: string
  /** 一句话定位 */
  subtitle: string
  summary: string
  /** 主要功能 / 亮点（简历中也会用到） */
  highlights: string[]
  tags: string[]
  /** 时间，YYYY-MM */
  period: string
  /** 仓库链接，留空则不显示 */
  repoUrl: string
  /** 演示链接，留空则不显示 */
  demoUrl: string
  cover: Cover
  /** 是否在首页「精选项目」展示 */
  featured: boolean
  order: number
  /** 详情（Markdown） */
  content: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

/* ---------- 博客 ---------- */

export interface Post {
  id: ID
  slug: string
  title: string
  summary: string
  tags: string[]
  cover: Cover
  /** 发布日期，YYYY-MM-DD */
  date: string
  published: boolean
  /** 正文（Markdown） */
  content: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

/* ---------- 留言 ---------- */

export interface Message {
  id: ID
  name: string
  email: string
  subject: string
  content: string
  createdAt: ISODateTime
  read: boolean
}

/* ---------- 站点设置 ---------- */

export interface SocialLink {
  id: ID
  label: string
  url: string
}

export interface Settings {
  siteTitle: string
  siteDescription: string
  /** 强调色 #RRGGBB */
  accentColor: string
  /** 为空时前台不显示邮箱入口 */
  email: string
  /** GitHub 用户名，为空时前台不显示 GitHub 链接 */
  githubUsername: string
  /** 其他社交链接（掘金、CSDN 等） */
  socialLinks: SocialLink[]
}

/* ---------- 输入类型（id 与时间戳由 API 层生成） ---------- */

export type SkillInput = Omit<Skill, 'id' | 'order'>
export type ProjectInput = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>
export type PostInput = Omit<Post, 'id' | 'createdAt' | 'updatedAt'>
export type MessageInput = Pick<Message, 'name' | 'email' | 'subject' | 'content'>

/* ---------- 聚合 / 备份 ---------- */

/** 站点可发布的全部内容（默认内容、导出发布内容使用） */
export interface SiteContent {
  profile: Profile
  skills: Skill[]
  projects: Project[]
  posts: Post[]
  settings: Settings
}

export type BackupKind = 'full' | 'publishable'

/** 默认内容（种子）中各集合的 id 列表 */
export interface SeedIds {
  skills: ID[]
  projects: ID[]
  posts: ID[]
}

export interface BackupFile {
  app: 'zyh-portfolio'
  version: 1
  /** full：完整备份（含留言、草稿）；publishable：发布内容（不含留言和草稿） */
  kind: BackupKind
  exportedAt: ISODateTime
  data: SiteContent & { messages?: Message[] }
  /**
   * 导出时浏览器已知的默认内容 id。
   * 作为 published-content.json 使用时，据此区分「之后新增的 Markdown」（追加）和「已在后台删除的条目」（不恢复）。
   */
  seedIds?: SeedIds
}

/* ---------- 认证与系统 ---------- */

export interface AuthSession {
  username: string
  /** 过期时间（毫秒时间戳） */
  expiresAt: number
}

export type ContentKey = 'profile' | 'skills' | 'projects' | 'posts' | 'settings'

export interface SystemStatus {
  storage: 'localStorage' | 'memory'
  usedBytes: number
  schemaVersion: number
  /** 哪些内容在后台被修改过（修改过的集合不会被新的默认内容覆盖） */
  dirty: Record<ContentKey, boolean>
  /** 仓库默认内容有更新、但因本地修改而没有完全同步的集合 */
  pendingSeedUpdate: ContentKey[]
}
