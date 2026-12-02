/**
 * 默认内容（种子）：首次访问时写入 localStorage，见 src/api/db.ts。
 *
 * 如果存在 src/data/published-content.json（后台「导出发布内容」得到的文件），它会作为默认内容；
 * 在那之后仓库里新增的 Markdown 仍会被追加，而导出时已在后台删除的条目不会恢复。
 */
import { hashString } from '@/lib/crypto'
import { backupFileSchema, describeFirstIssue } from '@/lib/schemas'
import type { ContentKey, SeedIds, Settings, SiteContent } from '@/types'
import { contentPosts, contentProjects } from './content'
import { defaultProfile } from './profile'
import { siteConfig } from './site.config'
import { defaultSkills } from './skills'

const publishedFiles = import.meta.glob('./published-content.json', {
  eager: true,
  import: 'default',
})

const defaultSettings: Settings = {
  siteTitle: siteConfig.siteTitle,
  siteDescription: siteConfig.siteDescription,
  accentColor: siteConfig.accentColor,
  email: siteConfig.email,
  githubUsername: siteConfig.githubUsername,
  socialLinks: siteConfig.socialLinks,
}

interface Identifiable {
  id: string
  slug?: string
}

/** 把仓库里「导出之后才新增」的条目追加到发布内容中 */
function appendNew<T extends Identifiable>(list: T[], fromRepo: T[], knownIds: string[] = []): T[] {
  const extra = fromRepo.filter(
    (item) =>
      !knownIds.includes(item.id) &&
      !list.some(
        (existing) => existing.id === item.id || (item.slug && existing.slug === item.slug),
      ),
  )
  return [...list, ...extra]
}

export function buildSeed(published: unknown = Object.values(publishedFiles)[0]): SiteContent {
  const base: SiteContent = {
    profile: defaultProfile,
    skills: defaultSkills,
    projects: contentProjects,
    posts: contentPosts,
    settings: defaultSettings,
  }
  if (published === undefined) return base

  const parsed = backupFileSchema.safeParse(published)
  if (!parsed.success) {
    console.warn(
      `[seed] published-content.json 格式不正确，已忽略：${describeFirstIssue(parsed.error)}`,
    )
    return base
  }
  const { data, seedIds } = parsed.data
  return {
    profile: data.profile,
    settings: data.settings,
    skills: appendNew(data.skills, base.skills, seedIds?.skills),
    projects: appendNew(data.projects, base.projects, seedIds?.projects),
    posts: appendNew(data.posts, base.posts, seedIds?.posts),
  }
}

export function seedIdsOf(content: SiteContent): SeedIds {
  return {
    skills: content.skills.map((s) => s.id),
    projects: content.projects.map((p) => p.id),
    posts: content.posts.map((p) => p.id),
  }
}

type SeedCache = { content: SiteContent; hashes: Record<ContentKey, string> }

let cached: SeedCache | null = null

function computeSeedCache(content: SiteContent): SeedCache {
  return {
    content,
    hashes: {
      profile: hashString(JSON.stringify(content.profile)),
      skills: hashString(JSON.stringify(content.skills)),
      projects: hashString(JSON.stringify(content.projects)),
      posts: hashString(JSON.stringify(content.posts)),
      settings: hashString(JSON.stringify(content.settings)),
    },
  }
}

/**
 * 默认内容及各集合的哈希。
 * 某个集合的哈希变化说明仓库里这部分内容更新了（例如新增了 Markdown 文件），见 src/api/db.ts。
 */
export function getSeed(): SeedCache {
  cached ??= computeSeedCache(buildSeed())
  return cached
}

/** 仅供测试：替换默认内容，传 null 恢复为仓库内容 */
export function overrideSeedForTests(content: SiteContent | null): void {
  cached = content ? computeSeedCache(content) : null
}
