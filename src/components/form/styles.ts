import { cn } from '@/lib/utils'

/** 文本输入框 / 文本域 / 下拉框共用的样式 */
export const inputClass = cn(
  'block w-full rounded-lg border border-white/15 bg-abyss-950/60 px-3 py-2.5 text-[15px] text-foam',
  'placeholder:text-haze transition-colors',
  'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30',
  'aria-[invalid=true]:border-danger/70 aria-[invalid=true]:focus:ring-danger/25',
  'disabled:cursor-not-allowed disabled:opacity-60',
)
