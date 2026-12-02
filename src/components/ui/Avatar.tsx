import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * 「舷窗」头像：用姓氏生成的 SVG，不依赖外部图片。
 * 外圈是带铆钉的金属框，里面是深海和几个气泡。
 */
export function Avatar({
  text,
  className,
  title,
  decorative = false,
}: {
  text: string
  className?: string
  title?: string
  /** 旁边已有姓名文字时设为装饰性，读屏软件跳过 */
  decorative?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const bolts = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4 + Math.PI / 8
    return { cx: 100 + Math.cos(angle) * 88, cy: 100 + Math.sin(angle) * 88 }
  })
  const label = title ?? `${text}的头像`
  return (
    <svg
      viewBox="0 0 200 200"
      className={cn('block', className)}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      <defs>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3B6683" />
          <stop offset="0.5" stopColor="#1B4A72" />
          <stop offset="1" stopColor="#0B2A44" />
        </linearGradient>
        <radialGradient id={`${id}-water`} cx="0.38" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#1F6E86" />
          <stop offset="0.55" stopColor="#0E3A57" />
          <stop offset="1" stopColor="#061A2B" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="98" fill={`url(#${id}-ring)`} />
      <circle cx="100" cy="100" r="97" fill="none" stroke="#E6F1F8" strokeOpacity="0.18" />
      {bolts.map((bolt, i) => (
        <circle key={i} cx={bolt.cx} cy={bolt.cy} r="3.2" fill="#A9C1D3" fillOpacity="0.55" />
      ))}
      <circle cx="100" cy="100" r="78" fill={`url(#${id}-water)`} />
      <circle cx="100" cy="100" r="78" fill="none" stroke="#061A2B" strokeWidth="3" />
      {/* 玻璃高光 */}
      <path
        d="M48 74 A56 56 0 0 1 98 36"
        fill="none"
        stroke="#E6F1F8"
        strokeOpacity="0.22"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle
        cx="146"
        cy="128"
        r="5"
        fill="none"
        stroke="#E6F1F8"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <circle
        cx="136"
        cy="146"
        r="3"
        fill="none"
        stroke="#E6F1F8"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />
      <circle
        cx="58"
        cy="138"
        r="2.5"
        fill="none"
        stroke="#E6F1F8"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />
      <text
        x="100"
        y="103"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={text.length > 1 ? 54 : 76}
        fontWeight="600"
        fill="#E6F1F8"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {text}
      </text>
    </svg>
  )
}
