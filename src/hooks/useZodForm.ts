import { useCallback, useState } from 'react'
import { flushSync } from 'react-dom'
import type { z } from 'zod'
import { toFieldErrors } from '@/lib/schemas'

/**
 * 极简表单状态：值、字段错误、是否修改过；提交时用 zod 整体校验。
 * 错误键是字段路径，例如 'title'、'education.0.school'。
 */
export function useZodForm<S extends z.ZodType>(schema: S, initial: z.input<S>) {
  type Values = z.input<S>
  const [values, setValuesState] = useState<Values>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  /** 修改某个顶层字段，并清除该字段（及其子路径）的错误 */
  const setField = useCallback(<K extends keyof Values>(key: K, value: Values[K]) => {
    setValuesState((current) => ({ ...(current as object), [key]: value }) as Values)
    setDirty(true)
    setErrors((current) => {
      const prefix = String(key)
      const next = Object.fromEntries(
        Object.entries(current).filter(
          ([path]) => path !== prefix && !path.startsWith(`${prefix}.`),
        ),
      )
      return Object.keys(next).length === Object.keys(current).length ? current : next
    })
  }, [])

  /** 校验全部字段：通过返回解析后的数据，否则返回 null 并记录错误 */
  const validate = useCallback((): z.output<S> | null => {
    const result = schema.safeParse(values)
    if (!result.success) {
      // 同步渲染出错误状态（aria-invalid），调用方可以立刻把焦点移到第一个出错的字段
      flushSync(() => setErrors(toFieldErrors(result.error)))
      return null
    }
    setErrors({})
    return result.data
  }, [schema, values])

  /** 用新的初始值重置表单（例如保存成功后） */
  const reset = useCallback((next: Values) => {
    setValuesState(next)
    setErrors({})
    setDirty(false)
  }, [])

  return { values, setField, errors, setErrors, validate, dirty, reset }
}
