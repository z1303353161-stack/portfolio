import type { SystemStatus } from '@/types'
import { readMeta, SCHEMA_VERSION } from './db'
import { requireAuth } from './session'
import { storageKind, usedBytes } from './storage'

export const systemApi = {
  /** 后台仪表盘使用：存储方式、占用空间、默认内容同步状态 */
  async status(): Promise<SystemStatus> {
    await requireAuth()
    const meta = readMeta()
    return {
      storage: storageKind(),
      usedBytes: usedBytes(),
      schemaVersion: SCHEMA_VERSION,
      dirty: { ...meta.dirty },
      pendingSeedUpdate: [...meta.pendingSeedUpdate],
    }
  },
}
