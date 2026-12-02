import type { Post, PostInput, Project, ProjectInput } from '@/types'

/** 去掉服务端生成的字段（id、时间戳），得到可编辑的表单数据 */
export function toPostInput(post: Post): PostInput {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = post
  return input
}

export function toProjectInput(project: Project): ProjectInput {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = project
  return input
}
