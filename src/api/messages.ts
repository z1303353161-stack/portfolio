import { createId } from '@/lib/crypto'
import { messageInputSchema } from '@/lib/schemas'
import type { Message, MessageInput } from '@/types'
import { readMessages, writeMessages } from './db'
import { ApiError, parseOrThrow } from './errors'
import { requireAuth } from './session'

/** 本地最多保留的留言数，超出时丢弃最早的，避免占满存储 */
export const MAX_MESSAGES = 200

function sortByNewest(messages: Message[]): Message[] {
  return [...messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const messagesApi = {
  /** 访客提交留言（公开接口，无需登录） */
  async create(input: MessageInput): Promise<Message> {
    const data = parseOrThrow(messageInputSchema, input)
    const message: Message = {
      ...data,
      id: createId('msg'),
      createdAt: new Date().toISOString(),
      read: false,
    }
    writeMessages(sortByNewest([message, ...readMessages()]).slice(0, MAX_MESSAGES))
    return message
  },

  /** 以下为后台接口 */
  async list(): Promise<Message[]> {
    await requireAuth()
    return sortByNewest(readMessages())
  },

  async setRead(id: string, read: boolean): Promise<void> {
    await requireAuth()
    const messages = readMessages()
    const target = messages.find((m) => m.id === id)
    if (!target) throw new ApiError('NOT_FOUND', '这条留言不存在或已被删除')
    target.read = read
    writeMessages(messages)
  },

  async markAllRead(): Promise<void> {
    await requireAuth()
    writeMessages(readMessages().map((m) => ({ ...m, read: true })))
  },

  async remove(id: string): Promise<void> {
    await requireAuth()
    const messages = readMessages()
    if (!messages.some((m) => m.id === id))
      throw new ApiError('NOT_FOUND', '这条留言不存在或已被删除')
    writeMessages(messages.filter((m) => m.id !== id))
  },

  async clear(): Promise<void> {
    await requireAuth()
    writeMessages([])
  },
}
