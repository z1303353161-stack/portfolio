import { useCallback } from 'react'
import { errorMessage, isApiError } from '@/api'
import { useToast } from '@/context/feedback'
import { useAuth } from '../auth/auth-context'

export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; message: string; fieldErrors: Record<string, string> }

/**
 * 执行后台写操作：成功时提示，失败时统一处理——
 * 登录过期则回到登录页，其他错误用 toast 提示，并把字段级错误交给表单显示。
 */
export function useApiAction() {
  const toast = useToast()
  const { expire } = useAuth()

  return useCallback(
    async <T>(
      action: () => Promise<T>,
      options: { success?: string } = {},
    ): Promise<ActionResult<T>> => {
      try {
        const data = await action()
        if (options.success) toast.success(options.success)
        return { ok: true, data }
      } catch (error) {
        if (isApiError(error) && error.code === 'UNAUTHORIZED') {
          toast.error('登录已过期，请重新登录')
          expire()
        } else {
          toast.error(errorMessage(error))
        }
        return {
          ok: false,
          message: errorMessage(error),
          fieldErrors: isApiError(error) ? error.fieldErrors : {},
        }
      }
    },
    [toast, expire],
  )
}
