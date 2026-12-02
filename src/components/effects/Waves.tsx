import { useId } from 'react'
import { cn } from '@/lib/utils'

/** 一个周期 1440 宽的波形，首尾相接，横向平移 50% 即可无缝循环 */
const CREST =
  'M0 60 C240 100 480 20 720 60 C960 100 1200 20 1440 60 C1680 100 1920 20 2160 60 C2400 100 2640 20 2880 60'
const AREA = `${CREST} V120 H0 Z`

/**
 * Hero 底部的柔和波浪：两层波形以不同速度缓慢平移。
 * 填充从波峰向下渐隐到透明，和下面的内容区之间没有硬边；开启「减少动态效果」时静止。
 */
export function Waves({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <div className={cn('pointer-events-none overflow-hidden', className)} aria-hidden="true">
      <svg
        viewBox="0 0 2880 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-full w-[200%] animate-tide-slow motion-reduce:animate-none"
      >
        <defs>
          <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-accent)', stopOpacity: 0.12 }} />
            <stop offset="1" style={{ stopColor: 'var(--color-accent)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path d={AREA} fill={`url(#${id}-fade)`} />
        <path
          d={CREST}
          fill="none"
          stroke="var(--color-accent)"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <svg
        viewBox="0 0 2880 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-[65%] w-[200%] animate-tide motion-reduce:animate-none [animation-direction:reverse]"
      >
        <path d={AREA} fill={`url(#${id}-fade)`} />
        <path
          d={CREST}
          fill="none"
          stroke="var(--color-foam)"
          strokeOpacity="0.14"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}
