import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Save } from 'lucide-react'
import { api } from '@/api'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/PageLoader'
import { useConfirm, useToast } from '@/context/feedback'
import { useZodForm } from '@/hooks/useZodForm'
import { toPostInput } from '@/lib/entities'
import { focusFirstInvalid } from '@/lib/focus'
import { todayString } from '@/lib/format'
import { postInputSchema } from '@/lib/schemas'
import { slugify } from '@/lib/utils'
import type { PostInput } from '@/types'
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

function emptyPost(): PostInput {
  return {
    slug: '',
    title: '',
    summary: '',
    tags: [],
    cover: { motif: 'waves', palette: 'lagoon' },
    date: todayString(),
    published: false,
    content: '## 背景\n\n\n## 过程\n\n\n## 小结\n\n',
  }
}

export default function PostEditorPage() {
  const { id } = useParams()
  const { data, error } = useAdminQuery(
    async () => {
      const posts = await api.posts.list({ includeDrafts: true })
      return {
        post: id ? posts.find((p) => p.id === id) : undefined,
        tags: [...new Set(posts.flatMap((p) => p.tags))],
      }
    },
    { scopes: [], key: id },
  )
  useAdminTitle(id ? '编辑文章' : '写文章')

  if (error) return <p className="text-danger">数据加载失败，请刷新页面重试。</p>
  if (!data) return <PageLoader />
  if (id && !data.post) {
    return (
      <EmptyState
        title="没有找到这篇文章"
        description="它可能已经被删除了。"
        action={
          <Link to="/admin/posts" className={adminButton('secondary')}>
            返回文章列表
          </Link>
        }
      />
    )
  }
  return (
    <PostForm
      key={id ?? 'new'}
      postId={data.post?.id}
      initial={data.post ? toPostInput(data.post) : emptyPost()}
      tagSuggestions={data.tags}
    />
  )
}

function PostForm({
  postId,
  initial,
  tagSuggestions,
}: {
  postId?: string
  initial: PostInput
  tagSuggestions: string[]
}) {
  const form = useZodForm(postInputSchema, initial)
  const { values, errors, setField } = form
  const [slugTouched, setSlugTouched] = useState(Boolean(postId))
  const navigate = useNavigate()
  const run = useApiAction()
  const toast = useToast()
  const confirm = useConfirm()
  useUnsavedChangesGuard(form.dirty)

  const onTitleChange = (title: string) => {
    setField('title', title)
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
    const successText = data.published ? '文章已保存并发布' : '草稿已保存'
    if (postId) {
      const result = await run(() => api.posts.update(postId, data), { success: successText })
      if (result.ok) form.reset(toPostInput(result.data))
      else form.setErrors(result.fieldErrors)
    } else {
      const result = await run(() => api.posts.create(data), { success: successText })
      if (result.ok) {
        form.reset(toPostInput(result.data))
        navigate(`/admin/posts/${result.data.id}/edit`, { replace: true })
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
    navigate('/admin/posts')
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label={postId ? '编辑文章' : '写文章'}>
      <button
        type="button"
        onClick={leave}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist hover:text-accent"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        返回文章列表
      </button>
      <PageHeader
        title={postId ? `编辑文章：${initial.title}` : '写文章'}
        description="带 * 的是必填项。关闭「发布」开关即为草稿，草稿不会出现在前台。"
        actions={
          postId &&
          initial.published && (
            <a
              href={`${import.meta.env.BASE_URL}blog/${initial.slug}`}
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
              label="标题"
              required
              className="md:col-span-2"
              value={values.title}
              onChange={onTitleChange}
              error={errors.title}
            />
            <TextField
              label="slug（网址）"
              required
              hint={`前台地址：/blog/${values.slug || 'your-slug'}；只能包含小写字母、数字和连字符`}
              value={values.slug}
              onChange={(v) => {
                setSlugTouched(true)
                setField('slug', v.trim().toLowerCase())
              }}
              error={errors.slug}
            />
            <TextField
              label="日期"
              required
              type="date"
              value={values.date}
              onChange={(v) => setField('date', v)}
              error={errors.date}
            />
            <TextAreaField
              label="摘要"
              required
              rows={2}
              className="md:col-span-2"
              hint="显示在文章列表和详情页标题下方"
              value={values.summary}
              onChange={(v) => setField('summary', v)}
              error={errors.summary}
            />
            <div className="md:col-span-2">
              <TagsInput
                label="标签"
                value={values.tags}
                onChange={(v) => setField('tags', v)}
                suggestions={tagSuggestions}
                error={errors.tags}
              />
            </div>
            <SwitchField
              className="md:col-span-2"
              label="发布"
              description="打开后文章会出现在前台博客列表中"
              checked={values.published}
              onChange={(v) => setField('published', v)}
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

        <Panel title="正文">
          <MarkdownEditor
            label="正文（Markdown）"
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
          {values.published ? '保存并发布' : '保存草稿'}
        </button>
      </FormActions>
    </form>
  )
}
