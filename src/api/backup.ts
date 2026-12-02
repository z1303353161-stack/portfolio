import { seedIdsOf } from '@/data/seed'
import { backupFileSchema, describeFirstIssue } from '@/lib/schemas'
import type { BackupFile, SiteContent } from '@/types'
import { readContent, readMessages, readMeta, replaceAllContent, resetAllContent } from './db'
import { ApiError } from './errors'
import { requireAuth } from './session'

function currentContent(): SiteContent {
  return {
    profile: readContent('profile'),
    skills: readContent('skills'),
    projects: readContent('projects'),
    posts: readContent('posts'),
    settings: readContent('settings'),
  }
}

export const backupApi = {
  /** 完整备份：全部内容 + 留言 + 草稿（不含账号密码） */
  async exportAll(): Promise<BackupFile> {
    await requireAuth()
    return {
      app: 'zyh-portfolio',
      version: 1,
      kind: 'full',
      exportedAt: new Date().toISOString(),
      data: { ...currentContent(), messages: readMessages() },
      seedIds: readMeta().seededIds,
    }
  },

  /**
   * 发布内容：不含留言和草稿。保存为 src/data/published-content.json 并重新部署后，
   * 所有访客看到的默认内容就是这份数据。
   */
  async exportPublishable(): Promise<BackupFile> {
    await requireAuth()
    const content = currentContent()
    const meta = readMeta()
    return {
      app: 'zyh-portfolio',
      version: 1,
      kind: 'publishable',
      exportedAt: new Date().toISOString(),
      data: { ...content, posts: content.posts.filter((p) => p.published) },
      // 记录导出时已知的默认条目，构建时据此只追加之后新增的 Markdown
      seedIds: {
        skills: [...new Set([...meta.seededIds.skills, ...seedIdsOf(content).skills])],
        projects: [...new Set([...meta.seededIds.projects, ...seedIdsOf(content).projects])],
        posts: [...new Set([...meta.seededIds.posts, ...seedIdsOf(content).posts])],
      },
    }
  },

  /** 导入备份：先完整校验，任何一处不合法都不会写入 */
  async importAll(json: unknown): Promise<{ kind: BackupFile['kind'] }> {
    await requireAuth()
    const parsed = backupFileSchema.safeParse(json)
    if (!parsed.success) {
      throw new ApiError('VALIDATION', `备份文件无法导入：${describeFirstIssue(parsed.error)}`)
    }
    const { data, kind } = parsed.data
    const { messages, ...content } = data
    replaceAllContent(content, kind === 'full' ? (messages ?? []) : undefined)
    return { kind }
  },

  /** 恢复默认数据：内容回到仓库默认值并清空留言，账号密码不变 */
  async resetToDefaults(): Promise<void> {
    await requireAuth()
    resetAllContent()
  },
}
