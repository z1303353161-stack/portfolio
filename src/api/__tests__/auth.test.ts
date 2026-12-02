import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/api'
import { ADMIN } from '@/test/utils'
import { LOGIN_LOCK_MS, MAX_LOGIN_FAILURES } from '../auth'
import { SESSION_TTL_MS } from '../session'
import { STORAGE_PREFIX } from '../storage'

async function loginError(username: string, password: string) {
  return api.auth.login(username, password).then(
    () => null,
    (e: unknown) => e as ApiError,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('登录', () => {
  it('默认账号可以登录，token 写入 localStorage', async () => {
    const session = await api.auth.login(ADMIN.username, ADMIN.password)
    expect(session.username).toBe('admin')
    expect(localStorage.getItem(`${STORAGE_PREFIX}token`)).toMatch(/^"[0-9a-f]{64}"$/)
    expect(await api.auth.currentSession()).toMatchObject({ username: 'admin' })
  })

  it('存储中没有明文密码，会话表只保存 token 的哈希', async () => {
    await api.auth.login(ADMIN.username, ADMIN.password)
    const dump = JSON.stringify({ ...localStorage })
    expect(dump).not.toContain(ADMIN.password)
    const token = JSON.parse(localStorage.getItem(`${STORAGE_PREFIX}token`)!)
    expect(localStorage.getItem(`${STORAGE_PREFIX}sessions`)).not.toContain(token)
  })

  it('账号或密码错误时提示剩余次数', async () => {
    const error = await loginError('admin', 'wrong-password')
    expect(error?.code).toBe('UNAUTHORIZED')
    expect(error?.message).toContain(`还可以再试 ${MAX_LOGIN_FAILURES - 1} 次`)
    expect((await loginError('root', ADMIN.password))?.code).toBe('UNAUTHORIZED')
    expect(await api.auth.currentSession()).toBeNull()
  })

  it(`连续输错 ${MAX_LOGIN_FAILURES} 次后锁定 30 秒，期间正确密码也不能登录`, async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T10:00:00Z'))
    for (let i = 0; i < MAX_LOGIN_FAILURES - 1; i++) await loginError('admin', 'bad')
    expect((await loginError('admin', 'bad'))?.code).toBe('LOCKED')
    expect((await loginError(ADMIN.username, ADMIN.password))?.code).toBe('LOCKED')

    vi.setSystemTime(new Date(Date.now() + LOGIN_LOCK_MS + 1000))
    await expect(api.auth.login(ADMIN.username, ADMIN.password)).resolves.toMatchObject({
      username: 'admin',
    })
  })

  it('登录 24 小时后过期', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T10:00:00Z'))
    await api.auth.login(ADMIN.username, ADMIN.password)
    vi.setSystemTime(new Date(Date.now() + SESSION_TTL_MS - 1000))
    expect(await api.auth.currentSession()).not.toBeNull()
    vi.setSystemTime(new Date(Date.now() + 2000))
    expect(await api.auth.currentSession()).toBeNull()
  })

  it('退出登录后 token 失效', async () => {
    await api.auth.login(ADMIN.username, ADMIN.password)
    const token = localStorage.getItem(`${STORAGE_PREFIX}token`)
    await api.auth.logout()
    expect(await api.auth.currentSession()).toBeNull()
    // 即使把旧 token 放回去也无效（服务端会话已删除）
    localStorage.setItem(`${STORAGE_PREFIX}token`, token!)
    expect(await api.auth.currentSession()).toBeNull()
  })
})

describe('修改密码', () => {
  it('当前密码错误时返回字段错误', async () => {
    await api.auth.login(ADMIN.username, ADMIN.password)
    const error = await api.auth.changePassword('not-current', 'Deep2026sea').then(
      () => null,
      (e: unknown) => e as ApiError,
    )
    expect(error?.code).toBe('VALIDATION')
    expect(error?.fieldErrors.current).toBe('当前密码不正确')
  })

  it('新密码太弱时被拒绝', async () => {
    await api.auth.login(ADMIN.username, ADMIN.password)
    await expect(api.auth.changePassword(ADMIN.password, 'weak')).rejects.toMatchObject({
      code: 'VALIDATION',
    })
  })

  it('修改成功后旧密码失效、新密码可用，其他会话被注销，当前会话保留', async () => {
    // 模拟另一台设备上的登录
    await api.auth.login(ADMIN.username, ADMIN.password)
    const otherToken = localStorage.getItem(`${STORAGE_PREFIX}token`)!
    await api.auth.login(ADMIN.username, ADMIN.password)
    const currentToken = localStorage.getItem(`${STORAGE_PREFIX}token`)!

    await api.auth.changePassword(ADMIN.password, 'Deep2026sea')
    expect(await api.auth.currentSession()).not.toBeNull()

    localStorage.setItem(`${STORAGE_PREFIX}token`, otherToken)
    expect(await api.auth.currentSession()).toBeNull()
    localStorage.setItem(`${STORAGE_PREFIX}token`, currentToken)

    await api.auth.logout()
    expect((await loginError(ADMIN.username, ADMIN.password))?.code).toBe('UNAUTHORIZED')
    await expect(api.auth.login(ADMIN.username, 'Deep2026sea')).resolves.toMatchObject({
      username: 'admin',
    })
  })

  it('未登录不能修改密码', async () => {
    await expect(api.auth.changePassword(ADMIN.password, 'Deep2026sea')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    })
  })
})
