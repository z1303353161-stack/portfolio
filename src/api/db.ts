/**
 * 本地「数据库」：负责初始化、默认内容同步和集合读写。
 *
 * 同步策略（详见 TECH_DESIGN 5.3）：
 * - 第一次访问：写入全部默认内容。
 * - 某个集合的默认内容变了（例如仓库新增了 Markdown 并重新部署）：
 *   · 该集合没在后台改过 → 直接替换成新的默认内容（普通访客走这条路）；
 *   · 改过 → 保留本地修改，只追加「从没见过」的新条目，已删除的不会复活，并记录为待同步。
 * - 某个集合数据损坏 → 只重置这个集合。
 */
import { z, type ZodType } from 'zod'
import { getSeed, seedIdsOf } from '@/data/seed'
import {
  messageSchema,
  postSchema,
  profileSchema,
  projectSchema,
  settingsSchema,
  skillSchema,
} from '@/lib/schemas'
import type { ContentKey, Message, SeedIds, SiteContent } from '@/types'
import { emitChange } from './events'
import { readJson, writeJson } from './storage'

/** 本地数据结构版本，结构有不兼容变化时 +1 */
export const SCHEMA_VERSION = 1

export const CONTENT_KEYS: ContentKey[] = ['profile', 'skills', 'projects', 'posts', 'settings']
type ListKey = 'skills' | 'projects' | 'posts'

export interface Meta {
  schemaVersion: number
  /** 写入本地时各集合默认内容的哈希 */
  seedHashes: Record<ContentKey, string>
  /** 在后台修改过的集合 */
  dirty: Record<ContentKey, boolean>
  /** 默认内容有更新但因本地修改没有完全同步的集合 */
  pendingSeedUpdate: ContentKey[]
  /** 已写入过本地的默认条目 id（用于区分「新增的默认条目」和「被删除的条目」） */
  seededIds: SeedIds
  initializedAt: string
}

const validators: Record<ContentKey, ZodType> = {
  profile: profileSchema,
  skills: z.array(skillSchema),
  projects: z.array(projectSchema),
  posts: z.array(postSchema),
  settings: settingsSchema,
}
const messagesValidator = z.array(messageSchema)

/** 本次页面生命周期内已经校验过的集合，避免每次读取都做完整校验 */
const validated = new Set<string>()

const cleanFlags = (): Record<ContentKey, boolean> => ({
  profile: false,
  skills: false,
  projects: false,
  posts: false,
  settings: false,
})

function freshMeta(): Meta {
  const { content, hashes } = getSeed()
  return {
    schemaVersion: SCHEMA_VERSION,
    seedHashes: { ...hashes },
    dirty: cleanFlags(),
    pendingSeedUpdate: [],
    seededIds: seedIdsOf(content),
    initializedAt: new Date().toISOString(),
  }
}

function isMeta(value: unknown): value is Meta {
  const meta = value as Meta | undefined
  return (
    !!meta &&
    meta.schemaVersion === SCHEMA_VERSION &&
    typeof meta.seedHashes === 'object' &&
    typeof meta.dirty === 'object' &&
    Array.isArray(meta.pendingSeedUpdate) &&
    typeof meta.seededIds === 'object'
  )
}

export function readMeta(): Meta {
  ensureDb()
  return readJson<Meta>('meta') as Meta
}

/** 有 id（和 slug）的条目 */
interface Entity {
  id: string
  slug?: string
}

function syncList(key: ListKey, meta: Meta, seedList: Entity[]): void {
  if (!meta.dirty[key]) {
    writeJson(key, seedList)
    meta.seededIds[key] = seedList.map((item) => item.id)
    return
  }
  const local = readJson<Entity[]>(key) ?? []
  const known = new Set(meta.seededIds[key] ?? [])
  const additions = seedList.filter(
    (item) =>
      !known.has(item.id) &&
      !local.some(
        (existing) => existing.id === item.id || (item.slug && existing.slug === item.slug),
      ),
  )
  if (additions.length > 0) writeJson(key, [...local, ...additions])
  meta.seededIds[key] = [...new Set([...known, ...seedList.map((item) => item.id)])]
  if (!meta.pendingSeedUpdate.includes(key)) meta.pendingSeedUpdate.push(key)
}

/**
 * 确保本地数据已初始化并与默认内容同步。每次接口调用前执行：
 * 正常情况下只读取一次很小的 meta，开销可以忽略。
 */
export function ensureDb(): void {
  const { content: seed, hashes } = getSeed()
  const stored = readJson<unknown>('meta')

  if (!isMeta(stored)) {
    // 第一次访问，或本地结构版本过旧：写入全部默认内容（已有留言尽量保留）
    for (const key of CONTENT_KEYS) writeJson(key, seed[key])
    if (!messagesValidator.safeParse(readJson('messages')).success) writeJson('messages', [])
    writeJson('meta', freshMeta())
    validated.clear()
    return
  }

  const meta = stored
  const changed = CONTENT_KEYS.filter((key) => meta.seedHashes[key] !== hashes[key])
  if (changed.length > 0) {
    for (const key of changed) {
      if (key === 'profile' || key === 'settings') {
        if (meta.dirty[key]) {
          if (!meta.pendingSeedUpdate.includes(key)) meta.pendingSeedUpdate.push(key)
        } else {
          writeJson(key, seed[key])
        }
      } else {
        syncList(key, meta, seed[key])
      }
      meta.seedHashes[key] = hashes[key]
    }
    writeJson('meta', meta)
  }

  // 每个集合在本次页面生命周期内校验一次，损坏时只重置这个集合
  for (const key of CONTENT_KEYS) {
    if (validated.has(key)) continue
    if (!validators[key].safeParse(readJson(key)).success) {
      console.warn(`[db] 本地数据「${key}」已损坏，已恢复为默认内容`)
      writeJson(key, seed[key])
    }
    validated.add(key)
  }
  if (!validated.has('messages')) {
    if (!messagesValidator.safeParse(readJson('messages')).success) writeJson('messages', [])
    validated.add('messages')
  }
}

/* ---------- 集合读写 ---------- */

export function readContent<K extends ContentKey>(key: K): SiteContent[K] {
  ensureDb()
  return readJson<SiteContent[K]>(key) ?? structuredClone(getSeed().content[key])
}

/** 写入内容集合：标记为「后台修改过」并广播变更 */
export function writeContent<K extends ContentKey>(key: K, value: SiteContent[K]): void {
  ensureDb()
  writeJson(key, value)
  const meta = readJson<Meta>('meta')
  if (meta && !meta.dirty[key]) {
    meta.dirty[key] = true
    writeJson('meta', meta)
  }
  emitChange(key)
}

export function readMessages(): Message[] {
  ensureDb()
  return readJson<Message[]>('messages') ?? []
}

export function writeMessages(messages: Message[]): void {
  ensureDb()
  writeJson('messages', messages)
  emitChange('messages')
}

/** 用导入的数据覆盖全部内容（视为后台修改） */
export function replaceAllContent(content: SiteContent, messages?: Message[]): void {
  ensureDb()
  for (const key of CONTENT_KEYS) writeJson(key, content[key])
  if (messages) writeJson('messages', messages)
  const meta = readJson<Meta>('meta') ?? freshMeta()
  meta.dirty = { profile: true, skills: true, projects: true, posts: true, settings: true }
  meta.pendingSeedUpdate = []
  writeJson('meta', meta)
  emitChange('all')
}

/** 恢复默认数据：内容回到仓库默认值、清空留言；账号密码不受影响 */
export function resetAllContent(): void {
  const { content } = getSeed()
  for (const key of CONTENT_KEYS) writeJson(key, content[key])
  writeJson('messages', [])
  writeJson('meta', freshMeta())
  validated.clear()
  emitChange('all')
}

/** 仅供测试：清空「已校验」缓存 */
export function resetDbCacheForTests(): void {
  validated.clear()
}
