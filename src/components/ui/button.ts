import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent font-semibold text-accent-ink hover:brightness-110',
  secondary: 'border border-white/20 text-foam hover:border-accent/70 hover:bg-white/5',
  ghost: 'text-mist hover:bg-white/5 hover:text-foam',
  danger: 'border border-danger/40 text-danger hover:bg-danger/10',
  subtle: 'bg-white/[0.07] text-foam hover:bg-white/[0.12]',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
}

/**
 * 按钮样式（可用于 button / Link / a）。
 * 前台用胶囊形（pill），后台用圆角矩形（rounded），按层级区分视觉。
 */
export function buttonClass(
  options: {
    variant?: ButtonVariant
    size?: ButtonSize
    shape?: 'pill' | 'rounded'
    className?: string
  } = {},
): string {
  const { variant = 'primary', size = 'md', shape = 'pill', className } = options
  return cn(
    base,
    variants[variant],
    sizes[size],
    shape === 'pill' ? 'rounded-full' : 'rounded-lg',
    className,
  )
}
