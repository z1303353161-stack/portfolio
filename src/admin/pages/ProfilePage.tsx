import type { FormEvent } from 'react'
import { Save } from 'lucide-react'
import { api } from '@/api'
import { Avatar } from '@/components/ui/Avatar'
import { PageLoader } from '@/components/ui/PageLoader'
import { useToast } from '@/context/feedback'
import { useZodForm } from '@/hooks/useZodForm'
import { createId } from '@/lib/crypto'
import { focusFirstInvalid } from '@/lib/focus'
import { profileSchema } from '@/lib/schemas'
import type { Education, Profile, TimelineItem } from '@/types'
import { TextAreaField, TextField } from '../components/fields'
import { FormActions, PageHeader, Panel } from '../components/Panel'
import { RepeatableList } from '../components/RepeatableList'
import { adminButton } from '../components/styles'
import { TagsInput } from '../components/TagsInput'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard'

export default function ProfilePage() {
  useAdminTitle('个人信息')
  const { data } = useAdminQuery(() => api.profile.get(), { scopes: [] })
  if (!data) return <PageLoader />
  return <ProfileForm initial={data} />
}

function ProfileForm({ initial }: { initial: Profile }) {
  const form = useZodForm(profileSchema, initial)
  const run = useApiAction()
  const toast = useToast()
  const { values, errors, setField } = form
  useUnsavedChangesGuard(form.dirty)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) {
      toast.error('有字段没有填写正确，请检查标红的地方')
      focusFirstInvalid(event.currentTarget as HTMLFormElement)
      return
    }
    const result = await run(() => api.profile.update(data), { success: '个人信息已保存' })
    if (result.ok) form.reset(result.data)
    else form.setErrors(result.fieldErrors)
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="个人信息">
      <PageHeader
        title="个人信息"
        description="首页 Hero、关于、简历页都使用这里的内容。邮箱和 GitHub 在「站点设置」中配置。"
      />
      <div className="space-y-6">
        <Panel title="基本信息">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField
                label="姓名"
                required
                value={values.name}
                onChange={(v) => setField('name', v)}
                error={errors.name}
              />
              <TextField
                label="头像文字"
                required
                hint="1–2 个字，默认使用姓氏"
                value={values.avatarText}
                onChange={(v) => setField('avatarText', v)}
                error={errors.avatarText}
              />
              <TextField
                label="身份"
                required
                className="sm:col-span-2"
                hint="显示在首页姓名下方和简历抬头"
                value={values.title}
                onChange={(v) => setField('title', v)}
                error={errors.title}
              />
              <TextField
                label="一句话介绍"
                required
                className="sm:col-span-2"
                value={values.tagline}
                onChange={(v) => setField('tagline', v)}
                error={errors.tagline}
              />
            </div>
            <div className="flex flex-col items-center gap-2">
              <Avatar text={values.avatarText || '?'} title="头像预览" className="size-28" />
              <p className="text-xs text-haze">头像预览</p>
            </div>
          </div>
          <TextAreaField
            label="简介"
            required
            className="mt-5"
            rows={7}
            hint="空一行表示分段"
            value={values.bio}
            onChange={(v) => setField('bio', v)}
            error={errors.bio}
          />
          <div className="mt-5">
            <TagsInput
              label="关注方向"
              max={8}
              value={values.interests}
              onChange={(v) => setField('interests', v)}
              error={errors.interests}
            />
          </div>
        </Panel>

        <Panel title="教育背景">
          <RepeatableList<Education>
            items={values.education}
            onChange={(items) => setField('education', items)}
            createItem={() => ({
              id: createId('edu'),
              school: '',
              major: '',
              degree: '本科',
              period: '',
              description: '',
            })}
            itemTitle={(item) => item.school || '新的教育经历'}
            addLabel="添加教育经历"
            emptyText="还没有教育经历"
            max={10}
            renderItem={(item, index, update) => (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  label="学校"
                  required
                  value={item.school}
                  onChange={(v) => update({ school: v })}
                  error={errors[`education.${index}.school`]}
                />
                <TextField
                  label="专业"
                  required
                  value={item.major}
                  onChange={(v) => update({ major: v })}
                  error={errors[`education.${index}.major`]}
                />
                <TextField
                  label="学历"
                  required
                  value={item.degree}
                  onChange={(v) => update({ degree: v })}
                  error={errors[`education.${index}.degree`]}
                />
                <TextField
                  label="时间"
                  required
                  placeholder="例如：2023 级 · 在读"
                  value={item.period}
                  onChange={(v) => update({ period: v })}
                  error={errors[`education.${index}.period`]}
                />
                <TextField
                  label="说明"
                  className="sm:col-span-2"
                  value={item.description}
                  onChange={(v) => update({ description: v })}
                  error={errors[`education.${index}.description`]}
                />
              </div>
            )}
          />
        </Panel>

        <Panel title="学习时间线" description="按时间先后排列，最后一条会用珊瑚色标出。">
          <RepeatableList<TimelineItem>
            items={values.timeline}
            onChange={(items) => setField('timeline', items)}
            createItem={() => ({ id: createId('tl'), date: '', title: '', description: '' })}
            itemTitle={(item) => item.title || '新的时间点'}
            addLabel="添加时间点"
            emptyText="还没有时间线"
            max={30}
            renderItem={(item, index, update) => (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <TextField
                  label="日期"
                  required
                  placeholder="例如：2026.10"
                  value={item.date}
                  onChange={(v) => update({ date: v })}
                  error={errors[`timeline.${index}.date`]}
                />
                <TextField
                  label="标题"
                  required
                  value={item.title}
                  onChange={(v) => update({ title: v })}
                  error={errors[`timeline.${index}.title`]}
                />
                <TextAreaField
                  label="描述"
                  rows={2}
                  className="sm:col-span-2"
                  value={item.description}
                  onChange={(v) => update({ description: v })}
                  error={errors[`timeline.${index}.description`]}
                />
              </div>
            )}
          />
        </Panel>
      </div>

      <FormActions note={form.dirty ? '有未保存的修改' : '所有修改已保存'}>
        <button type="submit" className={adminButton('primary')}>
          <Save className="size-4" aria-hidden="true" />
          保存个人信息
        </button>
      </FormActions>
    </form>
  )
}
