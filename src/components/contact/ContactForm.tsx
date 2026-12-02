import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CircleCheck, Send } from 'lucide-react'
import { api, errorMessage } from '@/api'
import { Field } from '@/components/form/Field'
import { inputClass } from '@/components/form/styles'
import { buttonClass } from '@/components/ui/button'
import { useSiteData } from '@/context/site-data'
import { useZodForm } from '@/hooks/useZodForm'
import { messageInputSchema } from '@/lib/schemas'
import { buildMailto, openMailto } from '@/lib/utils'
import type { MessageInput } from '@/types'

const EMPTY: MessageInput = { name: '', email: '', subject: '', content: '' }

type Status =
  | { state: 'idle' }
  | { state: 'submitting' }
  | { state: 'success'; mailto: string | null }
  | { state: 'error'; message: string }

/**
 * 留言表单：zod 校验 → 保存到本地（后台「留言」可见）→ 配置了邮箱时生成 mailto 邮件。
 * 静态托管没有服务端，真正把消息送到站长手里的是那封邮件。
 */
export function ContactForm() {
  const { settings } = useSiteData()
  const form = useZodForm(messageInputSchema, EMPTY)
  const [status, setStatus] = useState<Status>({ state: 'idle' })
  const formRef = useRef<HTMLFormElement>(null)
  const successRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (status.state === 'success') successRef.current?.focus()
  }, [status.state])

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) {
      // 把焦点移到第一个出错的输入框
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    setStatus({ state: 'submitting' })
    try {
      await api.messages.create(data)
      let mailto: string | null = null
      if (settings.email) {
        mailto = buildMailto(
          settings.email,
          data.subject || `来自${data.name}的留言`,
          `${data.content}\n\n——\n称呼：${data.name}\n邮箱：${data.email}`,
        )
        openMailto(mailto)
      }
      form.reset(EMPTY)
      setStatus({ state: 'success', mailto })
    } catch (error) {
      setStatus({ state: 'error', message: errorMessage(error, '留言没有保存成功，请稍后再试') })
    }
  }

  if (status.state === 'success') {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="rounded-2xl border border-accent/30 bg-accent/[0.06] p-6 outline-none sm:p-8"
      >
        <CircleCheck className="size-8 text-accent" aria-hidden="true" />
        <h3 className="mt-4 text-xl font-semibold text-white">留言已提交</h3>
        {status.mailto ? (
          <p className="mt-2 leading-7 text-mist">
            已经为你打开邮件客户端，发送那封邮件后我就能收到。如果没有自动打开，可以
            <a href={status.mailto} className="mx-1 text-accent underline underline-offset-4">
              手动打开邮件
            </a>
            。
          </p>
        ) : (
          <p className="mt-2 leading-7 text-mist">
            留言已保存。站点暂时没有公开邮箱，站长会在后台「留言」中查看。
          </p>
        )}
        <button
          type="button"
          onClick={() => setStatus({ state: 'idle' })}
          className={buttonClass({ variant: 'secondary', className: 'mt-6' })}
        >
          再写一条
        </button>
      </div>
    )
  }

  const { values, errors, setField } = form
  const submitting = status.state === 'submitting'

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      aria-label="留言表单"
      className="rounded-2xl border border-white/10 bg-abyss-900/50 p-6 sm:p-8"
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="称呼" required error={errors.name}>
          {(props) => (
            <input
              {...props}
              className={inputClass}
              autoComplete="name"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="怎么称呼你"
            />
          )}
        </Field>
        <Field label="邮箱" required error={errors.email}>
          {(props) => (
            <input
              {...props}
              type="email"
              inputMode="email"
              autoComplete="email"
              className={inputClass}
              value={values.email}
              onChange={(e) => setField('email', e.target.value)}
              placeholder="name@example.com"
            />
          )}
        </Field>
        <Field label="主题" error={errors.subject} className="sm:col-span-2">
          {(props) => (
            <input
              {...props}
              className={inputClass}
              value={values.subject}
              onChange={(e) => setField('subject', e.target.value)}
              placeholder="选填，例如：关于海座 SeaSeat 的问题"
            />
          )}
        </Field>
        <Field
          label="留言内容"
          required
          error={errors.content}
          hint={`${values.content.trim().length} / 1000 字，至少 10 个字`}
          className="sm:col-span-2"
        >
          {(props) => (
            <textarea
              {...props}
              rows={5}
              className={inputClass}
              value={values.content}
              onChange={(e) => setField('content', e.target.value)}
              placeholder="想聊的内容"
            />
          )}
        </Field>
      </div>

      {status.state === 'error' && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-foam"
        >
          {status.message}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={submitting} className={buttonClass({ size: 'lg' })}>
          <Send className="size-4" aria-hidden="true" />
          {submitting ? '正在提交…' : '提交留言'}
        </button>
        <p className="text-xs leading-5 text-haze">
          {settings.email
            ? '提交后会保存留言，并打开邮件客户端把内容发给我。'
            : '提交后留言会保存在本站后台。'}
        </p>
      </div>
    </form>
  )
}
