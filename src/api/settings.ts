import { settingsSchema } from '@/lib/schemas'
import type { Settings } from '@/types'
import { readContent, writeContent } from './db'
import { parseOrThrow } from './errors'
import { requireAuth } from './session'

export const settingsApi = {
  async get(): Promise<Settings> {
    return readContent('settings')
  },

  async update(input: Settings): Promise<Settings> {
    await requireAuth()
    const settings = parseOrThrow(settingsSchema, input)
    writeContent('settings', settings)
    return settings
  },
}
