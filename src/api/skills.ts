import { createId } from '@/lib/crypto'
import { skillInputSchema } from '@/lib/schemas'
import { SKILL_CATEGORIES, type Skill, type SkillInput } from '@/types'
import { readContent, writeContent } from './db'
import { ApiError, parseOrThrow } from './errors'
import { requireAuth } from './session'

/** 按分类顺序、再按分类内 order 排序 */
export function sortSkills(skills: Skill[]): Skill[] {
  return [...skills].sort(
    (a, b) =>
      SKILL_CATEGORIES.indexOf(a.category) - SKILL_CATEGORIES.indexOf(b.category) ||
      a.order - b.order ||
      a.name.localeCompare(b.name, 'zh-CN'),
  )
}

function findIndexOrThrow(skills: Skill[], id: string): number {
  const index = skills.findIndex((s) => s.id === id)
  if (index === -1) throw new ApiError('NOT_FOUND', '这项技能不存在或已被删除')
  return index
}

function nextOrder(skills: Skill[], category: Skill['category']): number {
  return Math.max(0, ...skills.filter((s) => s.category === category).map((s) => s.order)) + 1
}

export const skillsApi = {
  async list(): Promise<Skill[]> {
    return sortSkills(readContent('skills'))
  },

  async create(input: SkillInput): Promise<Skill> {
    await requireAuth()
    const data = parseOrThrow(skillInputSchema, input)
    const skills = readContent('skills')
    const skill: Skill = { ...data, id: createId('skill'), order: nextOrder(skills, data.category) }
    writeContent('skills', [...skills, skill])
    return skill
  },

  async update(id: string, input: SkillInput): Promise<Skill> {
    await requireAuth()
    const data = parseOrThrow(skillInputSchema, input)
    const skills = readContent('skills')
    const index = findIndexOrThrow(skills, id)
    const previous = skills[index]
    // 换了分类就排到新分类的最后
    const order =
      previous.category === data.category ? previous.order : nextOrder(skills, data.category)
    const updated: Skill = { ...previous, ...data, order }
    skills[index] = updated
    writeContent('skills', skills)
    return updated
  },

  async remove(id: string): Promise<void> {
    await requireAuth()
    const skills = readContent('skills')
    findIndexOrThrow(skills, id)
    writeContent(
      'skills',
      skills.filter((s) => s.id !== id),
    )
  },

  /** 在同一分类内上移 / 下移一位 */
  async move(id: string, direction: 'up' | 'down'): Promise<Skill[]> {
    await requireAuth()
    const skills = readContent('skills')
    const target = skills[findIndexOrThrow(skills, id)]
    const siblings = sortSkills(skills).filter((s) => s.category === target.category)
    const position = siblings.findIndex((s) => s.id === id)
    const swapWith = siblings[direction === 'up' ? position - 1 : position + 1]
    if (!swapWith) return sortSkills(skills)
    // 重新编号后交换，避免 order 重复导致交换无效
    const renumbered = new Map(siblings.map((s, i) => [s.id, i + 1]))
    renumbered.set(target.id, position + 1 + (direction === 'up' ? -1 : 1))
    renumbered.set(swapWith.id, position + 1)
    const next = skills.map((s) =>
      renumbered.has(s.id) ? { ...s, order: renumbered.get(s.id)! } : s,
    )
    writeContent('skills', next)
    return sortSkills(next)
  },
}
