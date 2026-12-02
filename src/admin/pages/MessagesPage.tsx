import { useState } from 'react'
import { CheckCheck, Mail, MailOpen, Reply, Trash2 } from 'lucide-react'
import { api } from '@/api'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/PageLoader'
import { useConfirm } from '@/context/feedback'
import { formatDateTime, formatRelative } from '@/lib/format'
import { buildMailto, cn } from '@/lib/utils'
import type { Message } from '@/types'
import { Badge, PageHeader } from '../components/Panel'
import { adminButton, iconButtonClass } from '../components/styles'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'

export default function MessagesPage() {
  useAdminTitle('留言')
  const { data: messages } = useAdminQuery(() => api.messages.list(), { scopes: ['messages'] })
  const [unreadOnly, setUnreadOnly] = useState(false)
  const run = useApiAction()
  const confirm = useConfirm()

  if (!messages) return <PageLoader />

  const unread = messages.filter((m) => !m.read).length
  const shown = unreadOnly ? messages.filter((m) => !m.read) : messages

  const remove = async (message: Message) => {
    const ok = await confirm({
      title: `删除 ${message.name} 的留言？`,
      message: '删除后无法恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (ok) await run(() => api.messages.remove(message.id), { success: '留言已删除' })
  }

  const clearAll = async () => {
    const ok = await confirm({
      title: `清空全部 ${messages.length} 条留言？`,
      message: '所有留言都会被删除，无法恢复。需要的话可以先在站点设置中导出完整备份。',
      confirmText: '清空留言',
      danger: true,
    })
    if (ok) await run(() => api.messages.clear(), { success: '留言已清空' })
  }

  return (
    <>
      <PageHeader
        title="留言"
        description="来自前台「联系我」表单的留言。网站部署在静态托管上，留言只保存在提交者自己的浏览器里；站长主要通过访客发出的邮件收到消息。"
        actions={
          messages.length > 0 && (
            <>
              <button
                type="button"
                disabled={unread === 0}
                onClick={() => run(() => api.messages.markAllRead(), { success: '已全部标为已读' })}
                className={adminButton('secondary')}
              >
                <CheckCheck className="size-4" aria-hidden="true" />
                全部标为已读
              </button>
              <button type="button" onClick={clearAll} className={adminButton('danger')}>
                <Trash2 className="size-4" aria-hidden="true" />
                清空留言
              </button>
            </>
          )
        }
      />

      <div
        role="group"
        aria-label="筛选留言"
        className="mb-4 inline-flex rounded-lg border border-white/15 p-0.5"
      >
        {[
          { value: false, label: `全部 ${messages.length}` },
          { value: true, label: `未读 ${unread}` },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            aria-pressed={unreadOnly === tab.value}
            onClick={() => setUnreadOnly(tab.value)}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm transition-colors',
              unreadOnly === tab.value ? 'bg-white/10 text-foam' : 'text-mist hover:text-foam',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={messages.length === 0 ? '还没有留言' : '没有未读留言'}
          description={
            messages.length === 0
              ? '访客在首页「联系我」提交的留言会出现在这里。'
              : '所有留言都已读过。'
          }
        />
      ) : (
        <ul className="space-y-3">
          {shown.map((message) => (
            <li
              key={message.id}
              className={cn(
                'rounded-xl border bg-abyss-900 p-5',
                message.read ? 'border-white/[0.08]' : 'border-coral/35',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{message.name}</span>
                    <a
                      href={`mailto:${message.email}`}
                      className="text-sm text-mist hover:text-accent"
                    >
                      {message.email}
                    </a>
                    {!message.read && <Badge tone="coral">未读</Badge>}
                  </p>
                  <p className="mt-1 text-xs text-haze" title={formatDateTime(message.createdAt)}>
                    {formatRelative(message.createdAt)}
                    {message.subject && (
                      <span className="ml-3 text-mist">主题：{message.subject}</span>
                    )}
                  </p>
                </div>
                <div className="flex gap-1">
                  <a
                    href={buildMailto(
                      message.email,
                      `Re: ${message.subject || '你的留言'}`,
                      `\n\n> ${message.content.replace(/\n/g, '\n> ')}`,
                    )}
                    className={iconButtonClass}
                    aria-label={`用邮件回复 ${message.name}`}
                    title="邮件回复"
                  >
                    <Reply className="size-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => run(() => api.messages.setRead(message.id, !message.read))}
                    className={iconButtonClass}
                    aria-label={
                      message.read
                        ? `把 ${message.name} 的留言标为未读`
                        : `把 ${message.name} 的留言标为已读`
                    }
                    title={message.read ? '标为未读' : '标为已读'}
                  >
                    {message.read ? (
                      <Mail className="size-4" aria-hidden="true" />
                    ) : (
                      <MailOpen className="size-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(message)}
                    className={cn(iconButtonClass, 'hover:text-danger')}
                    aria-label={`删除 ${message.name} 的留言`}
                    title="删除"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-foam/90">
                {message.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
