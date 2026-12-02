/**
 * localStorage 封装：所有键统一加前缀；浏览器禁用存储（如部分隐私模式）时退化为内存存储，
 * 页面仍可浏览，只是刷新后不保留修改。
 */
import { ApiError } from './errors'

export const STORAGE_PREFIX = 'zyh-portfolio:'

interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
  keys(): string[]
}

function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
    keys: () => [...map.keys()],
  }
}

function detectBackend(): { kind: 'localStorage' | 'memory'; store: KeyValueStore } {
  try {
    const ls = globalThis.localStorage
    const probe = `${STORAGE_PREFIX}__probe__`
    ls.setItem(probe, '1')
    ls.removeItem(probe)
    return {
      kind: 'localStorage',
      store: {
        getItem: (key) => ls.getItem(key),
        setItem: (key, value) => ls.setItem(key, value),
        removeItem: (key) => ls.removeItem(key),
        keys: () => {
          const keys: string[] = []
          for (let i = 0; i < ls.length; i++) {
            const key = ls.key(i)
            if (key !== null) keys.push(key)
          }
          return keys
        },
      },
    }
  } catch {
    return { kind: 'memory', store: createMemoryStore() }
  }
}

let backend: ReturnType<typeof detectBackend> | null = null

function getBackend() {
  backend ??= detectBackend()
  return backend
}

export function storageKind(): 'localStorage' | 'memory' {
  return getBackend().kind
}

/** 读取并解析 JSON；键不存在或内容损坏都返回 undefined */
export function readJson<T>(key: string): T | undefined {
  const raw = getBackend().store.getItem(STORAGE_PREFIX + key)
  if (raw === null) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    getBackend().store.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
  } catch {
    throw new ApiError(
      'STORAGE',
      '浏览器存储空间不足或已被禁用，保存失败。可以先导出备份，再清理不需要的留言或文章。',
    )
  }
}

export function removeKey(key: string): void {
  getBackend().store.removeItem(STORAGE_PREFIX + key)
}

/** 本站在 localStorage 中占用的大致字节数（UTF-16 每个字符 2 字节） */
export function usedBytes(): number {
  const { store } = getBackend()
  let total = 0
  for (const key of store.keys()) {
    if (!key.startsWith(STORAGE_PREFIX)) continue
    total += (key.length + (store.getItem(key)?.length ?? 0)) * 2
  }
  return total
}

/** 仅供测试：重新检测存储后端 */
export function resetStorageBackendForTests(): void {
  backend = null
}
