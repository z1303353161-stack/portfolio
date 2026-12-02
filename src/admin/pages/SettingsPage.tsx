import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Download, FileUp, KeyRound, RotateCcw, Save, UploadCloud } from 'lucide-react'
import { api } from '@/api'
import { PageLoader } from '@/components/ui/PageLoader'
import { useConfirm, useToast } from '@/context/feedback'
import { useZodForm } from '@/hooks/useZodForm'
import { contrastRatio, INK_DARK, INK_LIGHT, PAGE_BACKGROUND, readableInk } from '@/lib/color'
import { createId } from '@/lib/crypto'
import { focusFirstInvalid } from '@/lib/focus'
import { formatDateTime } from '@/lib/format'
import { changePasswordSchema, settingsSchema } from '@/lib/schemas'
import { ACCENT_PRESETS } from '@/lib/theme'
import { cn, downloadJson } from '@/lib/utils'
import type { Settings, SocialLink } from '@/types'
import { TextAreaField, TextField } from '../components/fields'
import { FormActions, PageHeader, Panel } from '../components/Panel'
import { RepeatableList } from '../components/RepeatableList'
import { adminButton } from '../components/styles'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard'

export default function SettingsPage() {
  useAdminTitle('站点设置')
  const { data } = useAdminQuery(() => api.settings.get(), { scopes: [] })
  if (!data) return <PageLoader />
  return (
    <>
      <PageHeader title="站点设置" description="站点信息、主题色、联系方式、账号安全和数据备份。" />
      <div className="space-y-6">
        <SettingsForm initial={data} />
        <PasswordForm />
        <DataPanel />
      </div>
    </>
  )
}

/** 强调色的对比度提示：作为文字（在深色背景上）和作为按钮底色（上面放文字）两种情况 */
function ContrastHint({ color }: { color: string }) {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return null
  const asText = contrastRatio(color, PAGE_BACKGROUND)
  const ink = readableInk(color)
  const asButton = contrastRatio(color, ink)
  const ok = (ratio: number) => ratio >= 4.5
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-haze">
      <li>
        作为文字时对比度 {asText.toFixed(1)}:1
        <span className={cn('ml-1', ok(asText) ? 'text-accent' : 'text-danger')}>
          {ok(asText) ? '（达到 AA）' : '（低于 AA 的 4.5:1，建议换浅一些的颜色）'}
        </span>
      </li>
      <li>
        作为按钮底色时，自动使用{ink === INK_DARK ? '深色' : ink === INK_LIGHT ? '白色' : ''}
        文字，对比度 {asButton.toFixed(1)}:1
        <span className={cn('ml-1', ok(asButton) ? 'text-accent' : 'text-danger')}>
          {ok(asButton) ? '（达到 AA）' : '（低于 AA）'}
        </span>
      </li>
    </ul>
  )
}

function SettingsForm({ initial }: { initial: Settings }) {
  const form = useZodForm(settingsSchema, initial)
  const { values, errors, setField } = form
  const run = useApiAction()
  const toast = useToast()
  useUnsavedChangesGuard(form.dirty)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) {
      toast.error('有字段没有填写正确，请检查标红的地方')
      focusFirstInvalid(event.currentTarget as HTMLFormElement)
      return
    }
    const result = await run(() => api.settings.update(data), { success: '站点设置已保存' })
    if (result.ok) form.reset(result.data)
    else form.setErrors(result.fieldErrors)
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="站点设置" className="space-y-6">
      <Panel title="站点信息">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <TextField
            label="站点标题"
            required
            hint="显示在浏览器标签页和页脚"
            value={values.siteTitle}
            onChange={(v) => setField('siteTitle', v)}
            error={errors.siteTitle}
          />
          <TextAreaField
            label="站点描述"
            rows={2}
            className="md:col-span-2"
            value={values.siteDescription}
            onChange={(v) => setField('siteDescription', v)}
            error={errors.siteDescription}
          />
        </div>
      </Panel>

      <Panel title="强调色" description="用于按钮、链接和高亮。保存后前台立即生效。">
        <fieldset>
          <legend className="sr-only">预设颜色</legend>
          <div className="flex flex-wrap gap-2">
            {ACCENT_PRESETS.map((preset) => (
              <label key={preset.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="accent-preset"
                  value={preset.value}
                  checked={values.accentColor.toUpperCase() === preset.value}
                  onChange={() => setField('accentColor', preset.value)}
                  className="peer sr-only"
                />
                <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/15 pl-2 pr-3 text-sm text-mist transition-colors peer-checked:border-accent peer-checked:text-foam peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                  <span
                    aria-hidden="true"
                    className="size-5 rounded-full"
                    style={{ background: preset.value }}
                  />
                  {preset.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 flex flex-wrap items-start gap-3">
          <label className="flex items-center gap-2 text-sm text-foam">
            自定义
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(values.accentColor) ? values.accentColor : '#2DD4BF'}
              onChange={(e) => setField('accentColor', e.target.value.toUpperCase())}
              className="h-9 w-12 cursor-pointer rounded-lg border border-white/15 bg-transparent p-1"
            />
          </label>
          <div className="w-40">
            <TextField
              label="颜色值"
              value={values.accentColor}
              onChange={(v) => setField('accentColor', v)}
              error={errors.accentColor}
            />
          </div>
          <div className="pt-7">
            <span
              className="inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold"
              style={{
                background: values.accentColor,
                color: /^#[0-9a-fA-F]{6}$/.test(values.accentColor)
                  ? readableInk(values.accentColor)
                  : INK_DARK,
              }}
            >
              按钮预览
            </span>
          </div>
        </div>
        <ContrastHint color={values.accentColor} />
      </Panel>

      <Panel title="联系方式" description="留空的项目不会在前台显示。邮箱也用于联系表单生成邮件。">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <TextField
            label="邮箱"
            type="email"
            placeholder="name@example.com"
            value={values.email}
            onChange={(v) => setField('email', v)}
            error={errors.email}
          />
          <TextField
            label="GitHub 用户名"
            placeholder="例如 octocat（不是完整链接）"
            hint={
              values.githubUsername
                ? `链接：https://github.com/${values.githubUsername}`
                : '填写后前台显示 GitHub 链接'
            }
            value={values.githubUsername}
            onChange={(v) => setField('githubUsername', v.trim())}
            error={errors.githubUsername}
          />
        </div>
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium text-foam">其他社交链接</p>
          <RepeatableList<SocialLink>
            items={values.socialLinks}
            onChange={(items) => setField('socialLinks', items)}
            createItem={() => ({ id: createId('link'), label: '', url: '' })}
            itemTitle={(item) => item.label || '新链接'}
            addLabel="添加链接"
            emptyText="还没有其他社交链接，例如掘金、CSDN、个人博客"
            max={8}
            renderItem={(item, index, update) => (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                <TextField
                  label="名称"
                  required
                  value={item.label}
                  onChange={(v) => update({ label: v })}
                  error={errors[`socialLinks.${index}.label`]}
                />
                <TextField
                  label="链接"
                  required
                  type="url"
                  placeholder="https://"
                  value={item.url}
                  onChange={(v) => update({ url: v })}
                  error={errors[`socialLinks.${index}.url`]}
                />
              </div>
            )}
          />
        </div>
      </Panel>

      <FormActions note={form.dirty ? '有未保存的修改' : '所有修改已保存'}>
        <button type="submit" className={adminButton()}>
          <Save className="size-4" aria-hidden="true" />
          保存设置
        </button>
      </FormActions>
    </form>
  )
}

function PasswordForm() {
  const empty = { current: '', next: '', confirm: '' }
  const form = useZodForm(changePasswordSchema, empty)
  const { values, errors, setField } = form
  const run = useApiAction()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) {
      focusFirstInvalid(event.currentTarget as HTMLFormElement)
      return
    }
    const result = await run(() => api.auth.changePassword(data.current, data.next), {
      success: '密码已修改，其他设备上的登录已失效',
    })
    if (result.ok) form.reset(empty)
    else form.setErrors(result.fieldErrors)
  }

  return (
    <Panel
      title="修改密码"
      description="至少 8 位，需要同时包含字母和数字。密码只以「盐 + SHA-256 哈希」的形式保存。"
    >
      <form
        onSubmit={onSubmit}
        noValidate
        aria-label="修改密码"
        className="grid grid-cols-1 gap-5 md:grid-cols-3"
      >
        <TextField
          label="当前密码"
          type="password"
          autoComplete="current-password"
          value={values.current}
          onChange={(v) => setField('current', v)}
          error={errors.current}
        />
        <TextField
          label="新密码"
          type="password"
          autoComplete="new-password"
          value={values.next}
          onChange={(v) => setField('next', v)}
          error={errors.next}
        />
        <TextField
          label="确认新密码"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          onChange={(v) => setField('confirm', v)}
          error={errors.confirm}
        />
        <div className="md:col-span-3">
          <button type="submit" className={adminButton('secondary')}>
            <KeyRound className="size-4" aria-hidden="true" />
            修改密码
          </button>
        </div>
      </form>
    </Panel>
  )
}

function DataPanel() {
  const run = useApiAction()
  const toast = useToast()
  const confirm = useConfirm()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)

  const exportFull = async () => {
    const result = await run(() => api.backup.exportAll(), { success: '完整备份已导出' })
    if (result.ok)
      downloadJson(`zyh-portfolio-backup-${result.data.exportedAt.slice(0, 10)}.json`, result.data)
  }

  const exportPublishable = async () => {
    const result = await run(() => api.backup.exportPublishable(), {
      success: '发布内容已导出，保存为 src/data/published-content.json 后重新部署即可',
    })
    if (result.ok) downloadJson('published-content.json', result.data)
  }

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    let json: unknown
    try {
      json = JSON.parse(await file.text())
    } catch {
      toast.error('这个文件不是有效的 JSON，无法导入')
      return
    }
    const exportedAt = (json as { exportedAt?: string })?.exportedAt
    const ok = await confirm({
      title: '导入备份并覆盖当前内容？',
      message: `个人信息、技能、项目、文章和站点设置都会被备份中的内容替换${exportedAt ? `（备份时间：${formatDateTime(exportedAt)}）` : ''}。建议先导出一份完整备份。`,
      confirmText: '导入并覆盖',
      danger: true,
    })
    if (!ok) return
    setImporting(true)
    await run(() => api.backup.importAll(json), { success: '备份已导入' })
    setImporting(false)
  }

  const reset = async () => {
    const ok = await confirm({
      title: '恢复默认数据？',
      message: '所有内容会恢复为仓库中的默认内容，留言会被清空；账号密码不变。这个操作无法撤销。',
      confirmText: '恢复默认数据',
      danger: true,
    })
    if (ok) await run(() => api.backup.resetToDefaults(), { success: '已恢复默认数据' })
  }

  return (
    <Panel
      title="数据管理"
      description="数据保存在当前浏览器的 localStorage 中。换浏览器或清理缓存前，请先导出备份。备份不包含账号密码。"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-white/10 p-4">
          <p className="text-sm font-medium text-foam">导出完整备份</p>
          <p className="mt-1 text-xs leading-5 text-haze">
            包含全部内容、草稿和留言，用于备份和迁移。
          </p>
          <button
            type="button"
            onClick={exportFull}
            className={adminButton('secondary', 'sm', 'mt-3')}
          >
            <Download className="size-4" aria-hidden="true" />
            导出 JSON
          </button>
        </div>
        <div className="rounded-lg border border-white/10 p-4">
          <p className="text-sm font-medium text-foam">导出发布内容</p>
          <p className="mt-1 text-xs leading-5 text-haze">
            不含留言和草稿。保存为{' '}
            <code className="text-sand">src/data/published-content.json</code>{' '}
            并重新部署后，所有访客都能看到这些修改。
          </p>
          <button
            type="button"
            onClick={exportPublishable}
            className={adminButton('secondary', 'sm', 'mt-3')}
          >
            <UploadCloud className="size-4" aria-hidden="true" />
            导出发布内容
          </button>
        </div>
        <div className="rounded-lg border border-white/10 p-4">
          <p className="text-sm font-medium text-foam">导入备份</p>
          <p className="mt-1 text-xs leading-5 text-haze">
            选择之前导出的 JSON 文件。导入前会完整校验，格式不对不会写入任何数据。
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={onFile}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className={adminButton('secondary', 'sm', 'mt-3')}
          >
            <FileUp className="size-4" aria-hidden="true" />
            {importing ? '正在导入…' : '选择备份文件'}
          </button>
        </div>
        <div className="rounded-lg border border-danger/25 p-4">
          <p className="text-sm font-medium text-foam">恢复默认数据</p>
          <p className="mt-1 text-xs leading-5 text-haze">
            回到仓库中的默认内容，并清空留言。账号密码不受影响。
          </p>
          <button type="button" onClick={reset} className={adminButton('danger', 'sm', 'mt-3')}>
            <RotateCcw className="size-4" aria-hidden="true" />
            恢复默认数据
          </button>
        </div>
      </div>
      <p className="mt-4 text-xs text-haze">
        忘记密码时：在浏览器开发者工具中删除 localStorage 里的{' '}
        <code className="text-sand">zyh-portfolio:credentials</code>，即可恢复默认账号。
      </p>
    </Panel>
  )
}
