import { randomHex, sha256Hex } from '@/lib/crypto'
import { loginSchema, newPasswordSchema } from '@/lib/schemas'
import type { AuthSession } from '@/types'
import { ApiError, parseOrThrow } from './errors'
import { emitChange } from './events'
import {
  clearToken,
  CREDENTIALS_KEY,
  getToken,
  LOGIN_GUARD_KEY,
  readCredentials,
  readSessions,
  requireAuth,
  saveSession,
  SESSION_TTL_MS,
  setToken,
  verifyToken,
  writeSessions,
} from './session'
import { readJson, removeKey, writeJson } from './storage'

/** 连续失败多少次后锁定 */
export const MAX_LOGIN_FAILURES = 5
/** 锁定时长 */
export const LOGIN_LOCK_MS = 30_000

interface LoginGuard {
  failures: number
  lockedUntil: number
}

/** 密码哈希：SHA-256(盐 + ':' + 密码) */
export function hashPassword(salt: string, password: string): Promise<string> {
  return sha256Hex(`${salt}:${password}`)
}

export const authApi = {
  /** 账号密码登录，成功后 token 写入 localStorage */
  async login(username: string, password: string): Promise<AuthSession> {
    const input = parseOrThrow(loginSchema, { username, password })
    const now = Date.now()
    const guard = readJson<LoginGuard>(LOGIN_GUARD_KEY) ?? { failures: 0, lockedUntil: 0 }

    if (guard.lockedUntil > now) {
      const seconds = Math.ceil((guard.lockedUntil - now) / 1000)
      throw new ApiError('LOCKED', `连续输错次数过多，请 ${seconds} 秒后再试`)
    }

    const credentials = readCredentials()
    const passwordHash = await hashPassword(credentials.salt, input.password)
    if (input.username !== credentials.username || passwordHash !== credentials.passwordHash) {
      const failures = guard.failures + 1
      if (failures >= MAX_LOGIN_FAILURES) {
        writeJson(LOGIN_GUARD_KEY, { failures: 0, lockedUntil: now + LOGIN_LOCK_MS })
        throw new ApiError(
          'LOCKED',
          `已连续输错 ${MAX_LOGIN_FAILURES} 次，请 ${LOGIN_LOCK_MS / 1000} 秒后再试`,
        )
      }
      writeJson(LOGIN_GUARD_KEY, { failures, lockedUntil: 0 })
      throw new ApiError(
        'UNAUTHORIZED',
        `账号或密码错误，还可以再试 ${MAX_LOGIN_FAILURES - failures} 次`,
      )
    }

    removeKey(LOGIN_GUARD_KEY)
    const token = randomHex(32)
    const record = {
      tokenHash: await sha256Hex(token),
      username: credentials.username,
      expiresAt: now + SESSION_TTL_MS,
    }
    saveSession(record, now)
    setToken(token)
    emitChange('auth')
    return { username: record.username, expiresAt: record.expiresAt }
  },

  /** 退出登录：删除服务端会话与本地 token */
  async logout(): Promise<void> {
    const token = getToken()
    if (token) {
      const tokenHash = await sha256Hex(token)
      writeSessions(readSessions().filter((s) => s.tokenHash !== tokenHash))
    }
    clearToken()
    emitChange('auth')
  },

  /** 当前登录状态（路由守卫使用） */
  async currentSession(): Promise<AuthSession | null> {
    const session = await verifyToken(getToken())
    return session ? { username: session.username, expiresAt: session.expiresAt } : null
  },

  /** 修改密码：校验当前密码，生成新盐；其他设备上的登录全部失效 */
  async changePassword(currentPassword: string, nextPassword: string): Promise<void> {
    const session = await requireAuth()
    const next = parseOrThrow(newPasswordSchema, nextPassword)
    const credentials = readCredentials()
    if ((await hashPassword(credentials.salt, currentPassword)) !== credentials.passwordHash) {
      throw new ApiError('VALIDATION', '当前密码不正确', { current: '当前密码不正确' })
    }
    if (currentPassword === next) {
      throw new ApiError('VALIDATION', '新密码不能与当前密码相同', {
        next: '新密码不能与当前密码相同',
      })
    }
    const salt = randomHex(16)
    writeJson(CREDENTIALS_KEY, {
      username: credentials.username,
      salt,
      passwordHash: await hashPassword(salt, next),
      updatedAt: new Date().toISOString(),
    })
    writeSessions(readSessions().filter((s) => s.tokenHash === session.tokenHash))
    emitChange('auth')
  },
}
