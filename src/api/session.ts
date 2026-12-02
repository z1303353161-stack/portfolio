/**
 * 登录态与鉴权（模拟后端）。
 * - 客户端只持有随机 token（localStorage 的 token 键）；
 * - 「服务端」sessions 表只保存 token 的 SHA-256 和过期时间；
 * - 写接口调用 requireAuth() 校验，相当于后端的鉴权中间件。
 */
import { defaultAdmin } from '@/data/site.config'
import { sha256Hex } from '@/lib/crypto'
import { ApiError } from './errors'
import { readJson, removeKey, writeJson } from './storage'

export const TOKEN_KEY = 'token'
export const SESSIONS_KEY = 'sessions'
export const CREDENTIALS_KEY = 'credentials'
export const LOGIN_GUARD_KEY = 'login-guard'

/** 登录有效期 24 小时 */
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000
/** 同时保留的会话数量上限 */
const MAX_SESSIONS = 10

export interface Credentials {
  username: string
  salt: string
  passwordHash: string
  updatedAt: string
}

export interface SessionRecord {
  tokenHash: string
  username: string
  expiresAt: number
}

export function getToken(): string | null {
  return readJson<string>(TOKEN_KEY) ?? null
}

export function setToken(token: string): void {
  writeJson(TOKEN_KEY, token)
}

export function clearToken(): void {
  removeKey(TOKEN_KEY)
}

export function readCredentials(): Credentials {
  const stored = readJson<Credentials>(CREDENTIALS_KEY)
  if (stored && stored.username && stored.salt && stored.passwordHash) return stored
  // 首次使用：写入仓库中的默认账号（只有盐和哈希，没有明文）
  const initial: Credentials = { ...defaultAdmin, updatedAt: '' }
  writeJson(CREDENTIALS_KEY, initial)
  return initial
}

export function readSessions(now: number = Date.now()): SessionRecord[] {
  const sessions = readJson<SessionRecord[]>(SESSIONS_KEY)
  if (!Array.isArray(sessions)) return []
  return sessions.filter((s) => s && typeof s.tokenHash === 'string' && s.expiresAt > now)
}

export function saveSession(record: SessionRecord, now: number = Date.now()): void {
  writeJson(SESSIONS_KEY, [...readSessions(now), record].slice(-MAX_SESSIONS))
}

export function writeSessions(sessions: SessionRecord[]): void {
  writeJson(SESSIONS_KEY, sessions)
}

/** 校验 token：返回对应会话，无效或过期返回 null */
export async function verifyToken(token: string | null): Promise<SessionRecord | null> {
  if (!token) return null
  const tokenHash = await sha256Hex(token)
  return readSessions().find((s) => s.tokenHash === tokenHash) ?? null
}

/** 写接口的鉴权：未登录或登录过期时抛出 UNAUTHORIZED */
export async function requireAuth(): Promise<SessionRecord> {
  const session = await verifyToken(getToken())
  if (!session) throw new ApiError('UNAUTHORIZED', '登录已过期，请重新登录')
  return session
}
