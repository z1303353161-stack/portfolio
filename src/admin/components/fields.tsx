import type { HTMLInputTypeAttribute, ReactNode } from 'react'
import { Field } from '@/components/form/Field'
import { inputClass } from '@/components/form/styles'
import { cn } from '@/lib/utils'

interface BaseProps {
  label: string
  error?: string
  hint?: ReactNode
  required?: boolean
  className?: string
}

export function TextField({
  value,
  onChange,
  type = 'text',
  placeholder,
  name,
  autoComplete,
  inputClassName,
  ...base
}: BaseProps & {
  value: string
  onChange: (value: string) => void
  type?: HTMLInputTypeAttribute
  placeholder?: string
  name?: string
  autoComplete?: string
  inputClassName?: string
}) {
  return (
    <Field {...base}>
      {(props) => (
        <input
          {...props}
          name={name}
          type={type}
          value={value}
          autoComplete={autoComplete}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, inputClassName)}
        />
      )}
    </Field>
  )
}

export function TextAreaField({
  value,
  onChange,
  rows = 4,
  placeholder,
  ...base
}: BaseProps & {
  value: string
  onChange: (value: string) => void
  rows?: number
  placeholder?: string
}) {
  return (
    <Field {...base}>
      {(props) => (
        <textarea
          {...props}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, 'leading-7')}
        />
      )}
    </Field>
  )
}

export function SelectField<T extends string>({
  value,
  onChange,
  options,
  ...base
}: BaseProps & {
  value: T
  onChange: (value: T) => void
  options: Array<{ value: T; label: string }>
}) {
  return (
    <Field {...base}>
      {(props) => (
        <select
          {...props}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className={cn(inputClass, 'appearance-auto pr-8')}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}

/** 开关：role="switch"，读屏软件读出「开 / 关」状态 */
export function SwitchField({
  label,
  description,
  checked,
  onChange,
  className,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div>
        <p className="text-sm font-medium text-foam">{label}</p>
        {description && <p className="mt-0.5 text-xs leading-5 text-haze">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
          checked ? 'border-accent bg-accent' : 'border-white/20 bg-white/10',
        )}
      >
        <span
          className={cn(
            'inline-block size-4 rounded-full transition-transform',
            checked ? 'translate-x-6 bg-accent-ink' : 'translate-x-1 bg-foam',
          )}
        />
      </button>
    </div>
  )
}
