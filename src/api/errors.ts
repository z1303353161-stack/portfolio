import type { ZodError, ZodType } from 'zod'
import { describeFirstIssue, toFieldErrors } from '@/lib/schemas'

/**
 * 接口错误码，与 HTTP 状态大致对应：
 * VALIDATION 400 · UNAUTHORIZED 401 · NOT_FOUND 404 · CONFLICT 409 · LOCKED 429 · STORAGE 507
 */
export type ApiErrorCode =
  'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' | 'UNAUTHORIZED' | 'LOCKED' | 'STORAGE'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  /** 表单字段级错误，例如 { slug: '这个 slug 已被使用' } */
  readonly fieldErrors: Record<string, string>

  constructor(code: ApiErrorCode, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

export function validationError(error: ZodError): ApiError {
  return new ApiError('VALIDATION', describeFirstIssue(error), toFieldErrors(error))
}

/** 用 schema 校验入参，失败时抛出 VALIDATION 错误（相当于后端的参数校验） */
export function parseOrThrow<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (!result.success) throw validationError(result.error)
  return result.data
}

/** 取出适合展示给用户的错误信息 */
export function errorMessage(error: unknown, fallback = '操作没有成功，请稍后重试'): string {
  if (error instanceof Error && error.message) return error.message
  return fallback
}

/** slug 在集合内必须唯一（更新时排除自身） */
export function assertUniqueSlug(
  items: Array<{ id: string; slug: string }>,
  slug: string,
  selfId?: string,
): void {
  if (items.some((item) => item.slug === slug && item.id !== selfId)) {
    throw new ApiError('CONFLICT', `slug「${slug}」已被使用，请换一个`, {
      slug: '这个 slug 已被使用，请换一个',
    })
  }
}
