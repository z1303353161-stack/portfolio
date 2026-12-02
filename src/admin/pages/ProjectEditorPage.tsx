import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Save } from 'lucide-react'
import { api } from '@/api'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/PageLoader'
import { useConfirm, useToast } from '@/context/feedback'
import { useZodForm } from '@/hooks/useZodForm'
import { toProjectInput } from '@/lib/entities'
import { focusFirstInvalid } from '@/lib/focus'
import { projectInputSchema } from '@/lib/schemas'
import { slugify } from '@/lib/utils'
import type { ProjectInput } from '@/types'
import { CoverPicker } from '../components/CoverPicker'
import { SwitchField, TextAreaField, TextField } from '../components/fields'
import { MarkdownEditor } from '../components/MarkdownEditor'
import { FormActions, PageHeader, Panel } from '../components/Panel'
import { adminButton } from '../components/styles'
import { TagsInput } from '../components/TagsInput'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard'

function emptyProject(order: number): ProjectInput {
  const now = new Date()
  return {
    slug: '',
    title: '',
    subtitle: '',
    summary: '',
    highlights: [],
    tags: [],
    period: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    repoUrl: '',
    demoUrl: '',
    cover: { motif: 'code', palette: 'lagoon' },
    featured: false,
    order,
    content: '## 做了什么\n\n\n## 实现思路\n\n\n## 涉及的知识点\n\n',
  }
}

export default function ProjectEditorPage() {
  const { id } = useParams()
  const { data, error } = useAdminQuery(
    async () => {
      const projects = await api.projects.list()
      const project = id ? projects.find((p) => p.id === id) : undefined
      const tags = [...new Set(projects.flatMap((p) => p.tags))]
      const nextOrder = Math.max(0, ...projects.map((p) => p.order)) + 1
      return { project, tags, nextOrder }
    },
    { scopes: [], key: id },
  )
  useAdminTitle(id ? '编辑项目' : '新建项目')

  if (error) return <p className="text-danger">数据加载失败，请刷新页面重试。</p>
  if (!data) return <PageLoader />
  if (id && !data.project) {
    return (
      <EmptyState
        title="没有找到这个项目"
        description="它可能已经被删除了。"
        action={
          <Link to="/admin/projects" className={adminButton('secondary')}>
            返回项目列表
          </Link>
        }
      />
    )
  }
  return (
    <ProjectForm
      key={id ?? 'new'}
      projectId={data.project?.id}
      initial={data.project ? toProjectInput(data.project) : emptyProject(data.nextOrder)}
      tagSuggestions={data.tags}
    />
  )
}

function ProjectForm({
  projectId,
  initial,
  tagSuggestions,
}: {
  projectId?: string
  initial: ProjectInput
  tagSuggestions: string[]
}) {
  const form = useZodForm(projectInputSchema, initial)
  const { values, errors, setField } = form
  const [slugTouched, setSlugTouched] = useState(Boolean(projectId))
  // 「主要功能」用多行文本编辑，保存时按行拆成数组（忽略空行）
  const [highlightsText, setHighlightsText] = useState(initial.highlights.join('\n'))
  const navigate = useNavigate()
  const run = useApiAction()
  const toast = useToast()
  const confirm = useConfirm()
  useUnsavedChangesGuard(form.dirty)

  const onTitleChange = (title: string) => {
    setField('title', title)
    // 新建时根据英文标题自动生成 slug（中文标题需要手动填写）
    if (!slugTouched) setField('slug', slugify(title))
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) {
      toast.error('有字段没有填写正确，请检查标红的地方')
      focusFirstInvalid(event.currentTarget as HTMLFormElement)
      return
    }
    if (projectId) {
      const result = await run(() => api.projects.update(projectId, data), {
        success: '项目已保存',
      })
      if (result.ok) form.reset(toProjectInput(result.data))
      else form.setErrors(result.fieldErrors)
    } else {
      const result = await run(() => api.projects.create(data), { success: '项目已创建' })
      if (result.ok) {
        form.reset(toProjectInput(result.data))
        navigate(`/admin/projects/${result.data.id}/edit`, { replace: true })
      } else {
        form.setErrors(result.fieldErrors)
      }
    }
  }

  const leave = async () => {
    if (form.dirty) {
      const ok = await confirm({
        title: '放弃未保存的修改？',
        message: '离开后，这次的修改不会保存。',
        confirmText: '放弃修改',
        danger: true,
      })
      if (!ok) return
    }
    navigate('/admin/projects')
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label={projectId ? '编辑项目' : '新建项目'}>
      <button
        type="button"
        onClick={leave}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist hover:text-accent"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        返回项目列表
      </button>
      <PageHeader
        title={projectId ? `编辑项目：${initial.title}` : '新建项目'}
        description="带 * 的是必填项。保存后前台立即更新。"
        actions={
          projectId && (
            <a
              href={`${import.meta.env.BASE_URL}projects/${initial.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={adminButton('secondary')}
            >
              在前台查看
            </a>
          )
        }
      />

      <div className="space-y-6">
        <Panel title="基本信息">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <TextField
              label="项目名称"
              required
              value={values.title}
              onChange={onTitleChange}
              error={errors.title}
            />
            <TextField
              label="slug（网址）"
              required
              hint={`前台地址：/projects/${values.slug || 'your-slug'}`}
              value={values.slug}
              onChange={(v) => {
                setSlugTouched(true)
                setField('slug', v.trim().toLowerCase())
              }}
              error={errors.slug}
            />
            <TextField
              label="一句话定位"
              required
              className="md:col-span-2"
              value={values.subtitle}
              onChange={(v) => setField('subtitle', v)}
              error={errors.subtitle}
            />
            <TextAreaField
              label="简介"
              required
              rows={3}
              className="md:col-span-2"
              value={values.summary}
              onChange={(v) => setField('summary', v)}
              error={errors.summary}
            />
            <TextAreaField
              label="主要功能"
              hint="每行一条，会显示在详情页侧栏和简历中"
              rows={4}
              className="md:col-span-2"
              value={highlightsText}
              onChange={(v) => {
                setHighlightsText(v)
                setField(
                  'highlights',
                  v
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean),
                )
              }}
              error={
                errors.highlights ??
                Object.entries(errors).find(([key]) => key.startsWith('highlights.'))?.[1]
              }
            />
            <div className="md:col-span-2">
              <TagsInput
                label="技术标签"
                value={values.tags}
                onChange={(v) => setField('tags', v)}
                suggestions={tagSuggestions}
                error={errors.tags}
              />
            </div>
            <TextField
              label="时间"
              required
              type="month"
              value={values.period}
              onChange={(v) => setField('period', v)}
              error={errors.period}
            />
            <TextField
              label="排序"
              required
              type="number"
              hint="数字越小越靠前"
              value={String(values.order)}
              onChange={(v) => setField('order', v === '' ? 0 : Number(v))}
              error={errors.order}
            />
            <TextField
              label="仓库链接"
              type="url"
              placeholder="https://github.com/…（留空则不显示）"
              value={values.repoUrl}
              onChange={(v) => setField('repoUrl', v)}
              error={errors.repoUrl}
            />
            <TextField
              label="演示链接"
              type="url"
              placeholder="https://…（留空则不显示）"
              value={values.demoUrl}
              onChange={(v) => setField('demoUrl', v)}
              error={errors.demoUrl}
            />
            <SwitchField
              className="md:col-span-2"
              label="在首页精选展示"
              description="首页最多展示 3 个精选项目"
              checked={values.featured}
              onChange={(v) => setField('featured', v)}
            />
          </div>
        </Panel>

        <Panel title="封面" description="封面由代码生成，选择图案和配色即可。">
          <CoverPicker
            value={values.cover}
            onChange={(cover) => setField('cover', cover)}
            title={values.title}
          />
        </Panel>

        <Panel title="项目详情">
          <MarkdownEditor
            label="详情（Markdown）"
            value={values.content}
            onChange={(v) => setField('content', v)}
            error={errors.content}
          />
        </Panel>
      </div>

      <FormActions note={form.dirty ? '有未保存的修改' : '所有修改已保存'}>
        <button type="button" onClick={leave} className={adminButton('secondary')}>
          返回
        </button>
        <button type="submit" className={adminButton()}>
          <Save className="size-4" aria-hidden="true" />
          {projectId ? '保存项目' : '创建项目'}
        </button>
      </FormActions>
    </form>
  )
}
