import { createContext, useContext } from 'react'
import { api } from '@/api'
import type { Post, Profile, Project, Settings, Skill } from '@/types'

/** 前台展示需要的全部数据（只包含已发布文章） */
export interface SiteData {
  profile: Profile
  skills: Skill[]
  projects: Project[]
  posts: Post[]
  settings: Settings
}

export async function loadSiteData(): Promise<SiteData> {
  const [profile, skills, projects, posts, settings] = await Promise.all([
    api.profile.get(),
    api.skills.list(),
    api.projects.list(),
    api.posts.list(),
    api.settings.get(),
  ])
  return { profile, skills, projects, posts, settings }
}

export const SiteDataContext = createContext<SiteData | null>(null)

export function useSiteData(): SiteData {
  const data = useContext(SiteDataContext)
  if (!data) throw new Error('useSiteData 必须在 SiteDataProvider 内使用')
  return data
}
