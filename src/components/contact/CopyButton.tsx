import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useToast } from '@/context/feedback'
import { cn, copyText } from '@/lib/utils'

/** 一键复制：按钮短暂显示「已复制」，同时用 toast 播报结果 */
export function CopyButton({
  text,
  label,
  className,
}: {
  text: string
  label: string
  className?: string
}) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const onCopy = async () => {
    if (await copyText(text)) {
      setCopied(true)
      toast.success(`已复制：${text}`)
    } else {
      toast.error('复制失败，请手动选择文字复制')
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 px-3 text-sm text-foam transition-colors hover:border-accent/60',
        className,
      )}
    >
      {copied ? (
        <Check className="size-4 text-accent" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
      {copied ? '已复制' : label}
    </button>
  )
}
