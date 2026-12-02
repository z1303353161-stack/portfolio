import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '@/api'
import { LevelMeter } from '@/components/ui/LevelMeter'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/PageLoader'
import { TechIcon } from '@/components/ui/TechIcon'
import { useConfirm } from '@/context/feedback'
import { useZodForm } from '@/hooks/useZodForm'
import { focusFirstInvalid } from '@/lib/focus'
import { SKILL_CATEGORY_LABELS, SKILL_LEVEL_LABELS } from '@/lib/labels'
import { skillInputSchema } from '@/lib/schemas'
import { TECH_ICON_OPTIONS } from '@/lib/tech-icons'
import { cn } from '@/lib/utils'
import {
  SKILL_CATEGORIES,
  type Skill,
  type SkillCategory,
  type SkillInput,
  type SkillLevel,
} from '@/types'
import { SelectField, TextField } from '../components/fields'
import { PageHeader, Panel } from '../components/Panel'
import { adminButton, iconButtonClass } from '../components/styles'
import { useAdminQuery } from '../hooks/useAdminQuery'
import { useAdminTitle } from '../hooks/useAdminTitle'
import { useApiAction } from '../hooks/useApiAction'

type EditorState =
  { mode: 'create'; category: SkillCategory } | { mode: 'edit'; skill: Skill } | null

export default function SkillsPage() {
  useAdminTitle('技能管理')
  const { data: skills } = useAdminQuery(() => api.skills.list(), { scopes: ['skills'] })
  const [editor, setEditor] = useState<EditorState>(null)
  const run = useApiAction()
  const confirm = useConfirm()

  if (!skills) return <PageLoader />

  const remove = async (skill: Skill) => {
    const ok = await confirm({
      title: `删除技能「${skill.name}」？`,
      message: '删除后前台技能列表和简历中都不再显示，此操作无法撤销。',
      confirmText: '删除',
      danger: true,
    })
    if (ok) await run(() => api.skills.remove(skill.id), { success: `已删除「${skill.name}」` })
  }

  return (
    <>
      <PageHeader
        title="技能管理"
        description="按分类维护技能。熟练度用「了解 / 入门 / 熟悉 / 熟练 / 精通」五级表示，同一分类内可以调整顺序。"
        actions={
          <button
            type="button"
            onClick={() => setEditor({ mode: 'create', category: 'language' })}
            className={adminButton()}
          >
            <Plus className="size-4" aria-hidden="true" />
            新增技能
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {SKILL_CATEGORIES.map((category) => {
          const items = skills.filter((s) => s.category === category)
          return (
            <Panel
              key={category}
              title={`${SKILL_CATEGORY_LABELS[category]}（${items.length}）`}
              actions={
                <button
                  type="button"
                  onClick={() => setEditor({ mode: 'create', category })}
                  className={adminButton('ghost', 'sm')}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  添加
                  <span className="sr-only">到{SKILL_CATEGORY_LABELS[category]}</span>
                </button>
              }
            >
              {items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/15 px-4 py-6 text-center text-sm text-haze">
                  这个分类还没有技能
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {items.map((skill, index) => (
                    <li key={skill.id} className="flex flex-wrap items-center gap-3 py-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.06]">
                        <TechIcon name={skill.icon} className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foam">{skill.name}</p>
                        <p className="truncate text-xs text-haze">{skill.note || '没有说明'}</p>
                      </div>
                      <LevelMeter level={skill.level} />
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          className={iconButtonClass}
                          disabled={index === 0}
                          onClick={() => run(() => api.skills.move(skill.id, 'up'))}
                          aria-label={`上移 ${skill.name}`}
                        >
                          <ArrowUp className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className={iconButtonClass}
                          disabled={index === items.length - 1}
                          onClick={() => run(() => api.skills.move(skill.id, 'down'))}
                          aria-label={`下移 ${skill.name}`}
                        >
                          <ArrowDown className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className={iconButtonClass}
                          onClick={() => setEditor({ mode: 'edit', skill })}
                          aria-label={`编辑 ${skill.name}`}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className={cn(iconButtonClass, 'hover:text-danger')}
                          onClick={() => remove(skill)}
                          aria-label={`删除 ${skill.name}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )
        })}
      </div>
      {editor && (
        <SkillEditor
          key={editor.mode === 'edit' ? editor.skill.id : `new-${editor.category}`}
          state={editor}
          onClose={() => setEditor(null)}
        />
      )}
    </>
  )
}

function SkillEditor({ state, onClose }: { state: NonNullable<EditorState>; onClose: () => void }) {
  const run = useApiAction()
  const initial: SkillInput =
    state.mode === 'edit'
      ? {
          name: state.skill.name,
          category: state.skill.category,
          level: state.skill.level,
          icon: state.skill.icon,
          note: state.skill.note,
        }
      : { name: '', category: state.category, level: 2, icon: 'code', note: '' }
  const form = useZodForm(skillInputSchema, initial)
  const { values, errors, setField } = form

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) {
      focusFirstInvalid(event.currentTarget as HTMLFormElement)
      return
    }
    const result =
      state.mode === 'edit'
        ? await run(() => api.skills.update(state.skill.id, data), {
            success: `已保存「${data.name}」`,
          })
        : await run(() => api.skills.create(data), { success: `已添加「${data.name}」` })
    if (result.ok) onClose()
    else form.setErrors(result.fieldErrors)
  }

  const formId = 'skill-editor-form'
  return (
    <Modal
      open
      onClose={onClose}
      title={state.mode === 'edit' ? `编辑技能：${state.skill.name}` : '新增技能'}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminButton('secondary')}>
            取消
          </button>
          <button type="submit" form={formId} className={adminButton()}>
            {state.mode === 'edit' ? '保存修改' : '添加技能'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="space-y-4">
        <TextField
          label="技能名称"
          required
          value={values.name}
          onChange={(v) => setField('name', v)}
          error={errors.name}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField<SkillCategory>
            label="分类"
            value={values.category}
            onChange={(v) => setField('category', v)}
            options={SKILL_CATEGORIES.map((c) => ({ value: c, label: SKILL_CATEGORY_LABELS[c] }))}
            error={errors.category}
          />
          <div>
            <SelectField
              label="图标"
              value={values.icon}
              onChange={(v) => setField('icon', v)}
              options={TECH_ICON_OPTIONS}
              error={errors.icon}
            />
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foam">熟练度</legend>
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3, 4, 5] as SkillLevel[]).map((level) => (
              <label key={level} className="cursor-pointer">
                <input
                  type="radio"
                  name="skill-level"
                  value={level}
                  checked={values.level === level}
                  onChange={() => setField('level', level)}
                  className="peer sr-only"
                />
                <span className="inline-flex h-9 items-center rounded-lg border border-white/15 px-3 text-sm text-mist transition-colors peer-checked:border-accent peer-checked:bg-accent/15 peer-checked:text-foam peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                  {level} {SKILL_LEVEL_LABELS[level]}
                </span>
              </label>
            ))}
          </div>
          {errors.level && <p className="mt-1.5 text-sm text-danger">{errors.level}</p>}
        </fieldset>
        <TextField
          label="说明"
          hint="简短说明在哪里用到，例如「海座 SeaSeat 的后端」"
          value={values.note}
          onChange={(v) => setField('note', v)}
          error={errors.note}
        />
        <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-abyss-950/50 p-3">
          <span className="grid size-9 place-items-center rounded-lg bg-white/[0.06]">
            <TechIcon name={values.icon} className="size-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foam">{values.name || '技能名称'}</p>
            <p className="truncate text-xs text-haze">{values.note || '说明'}</p>
          </div>
          <LevelMeter level={values.level as SkillLevel} />
        </div>
      </form>
    </Modal>
  )
}
