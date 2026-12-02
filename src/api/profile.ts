import { profileSchema } from '@/lib/schemas'
import type { Profile } from '@/types'
import { readContent, writeContent } from './db'
import { parseOrThrow } from './errors'
import { requireAuth } from './session'

export const profileApi = {
  async get(): Promise<Profile> {
    return readContent('profile')
  },

  async update(input: Profile): Promise<Profile> {
    await requireAuth()
    const profile = parseOrThrow(profileSchema, input)
    writeContent('profile', profile)
    return profile
  },
}
