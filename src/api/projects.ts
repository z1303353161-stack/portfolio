import { createId } from '@/lib/crypto'
import { projectInputSchema } from '@/lib/schemas'
import type { Project, ProjectInput } from '@/types'
import { readContent, writeContent } from './db'
import { ApiError, assertUniqueSlug, parseOrThrow } from './errors'
import { requireAuth } from './session'

/** 按 order 升序，其次按时间倒序 */
export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => a.order - b.order || b.period.localeCompare(a.period))
}

export const projectsApi = {
  async list(): Promise<Project[]> {
    return sortProjects(readContent('projects'))
  },

  async get(id: string): Promise<Project> {
    const project = readContent('projects').find((p) => p.id === id)
    if (!project) throw new ApiError('NOT_FOUND', '这个项目不存在或已被删除')
    return project
  },

  async getBySlug(slug: string): Promise<Project | null> {
    return readContent('projects').find((p) => p.slug === slug) ?? null
  },

  async create(input: ProjectInput): Promise<Project> {
    await requireAuth()
    const data = parseOrThrow(projectInputSchema, input)
    const projects = readContent('projects')
    assertUniqueSlug(projects, data.slug)
    const now = new Date().toISOString()
    const project: Project = { ...data, id: createId('project'), createdAt: now, updatedAt: now }
    writeContent('projects', [...projects, project])
    return project
  },

  async update(id: string, input: ProjectInput): Promise<Project> {
    await requireAuth()
    const data = parseOrThrow(projectInputSchema, input)
    const projects = readContent('projects')
    const index = projects.findIndex((p) => p.id === id)
    if (index === -1) throw new ApiError('NOT_FOUND', '这个项目不存在或已被删除')
    assertUniqueSlug(projects, data.slug, id)
    const updated: Project = { ...projects[index], ...data, updatedAt: new Date().toISOString() }
    projects[index] = updated
    writeContent('projects', projects)
    return updated
  },

  async remove(id: string): Promise<void> {
    await requireAuth()
    const projects = readContent('projects')
    if (!projects.some((p) => p.id === id))
      throw new ApiError('NOT_FOUND', '这个项目不存在或已被删除')
    writeContent(
      'projects',
      projects.filter((p) => p.id !== id),
    )
  },
}
