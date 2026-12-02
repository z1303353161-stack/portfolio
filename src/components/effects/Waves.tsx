import { cn } from '@/lib/utils'

/** 一个周期 1440 宽的波形，路径首尾相接，横向平移 50% 即可无缝循环 */
const WAVE =
  'M0 60 C240 100 480 20 720 60 C960 100 1200 20 1440 60 C1680 100 1920 20 2160 60 C2400 100 2640 20 2880 60 V120 H0 Z'

/** Hero 底部的柔和波浪：两层半透明波形以不同速度缓慢平移；减少动态效果时静止 */
export function Waves({ className }: { className?: string }) {
  return (
    <div className={cn('pointer-events-none overflow-hidden', className)} aria-hidden="true">
      <svg
        viewBox="0 0 2880 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-full w-[200%] animate-tide-slow motion-reduce:animate-none"
      >
        <path d={WAVE} fill="var(--color-accent)" fillOpacity="0.07" />
      </svg>
      <svg
        viewBox="0 0 2880 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-[70%] w-[200%] animate-tide motion-reduce:animate-none [animation-direction:reverse]"
      >
        <path d={WAVE} fill="var(--color-accent)" fillOpacity="0.05" />
      </svg>
    </div>
  )
}
