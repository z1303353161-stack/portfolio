import { useId, type ReactNode } from 'react'
import { COVER_MOTIF_LABELS, COVER_PALETTES_MAP, type PaletteColors } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { Cover, CoverMotif } from '@/types'

/**
 * 代码生成的封面：渐变底色 + 线条图案（SVG），不使用任何外部图片。
 * viewBox 固定 640×360（16:9），用 className 控制显示比例。
 */
export function CoverArt({
  cover,
  title,
  className,
  decorative = false,
}: {
  cover: Cover
  /** 用于替代文本，例如项目名称 */
  title: string
  className?: string
  /** 卡片里已经有标题时可设为装饰性图片，读屏软件跳过 */
  decorative?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const palette = COVER_PALETTES_MAP[cover.palette] ?? COVER_PALETTES_MAP.lagoon
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': `${title}的封面（${COVER_MOTIF_LABELS[cover.motif]}图案）` }

  return (
    <svg
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      className={cn('block h-full w-full', className)}
      {...a11y}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={palette.from} />
          <stop offset="1" stopColor={palette.to} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.78" cy="0.18" r="0.6">
          <stop offset="0" stopColor={palette.glow} stopOpacity="0.32" />
          <stop offset="1" stopColor={palette.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#${id}-bg)`} />
      <rect width="640" height="360" fill={`url(#${id}-glow)`} />
      {/* 斜射进水里的光 */}
      <path d="M120 0 L200 0 L120 360 L40 360 Z" fill={`url(#${id}-ray)`} />
      <path d="M430 0 L470 0 L380 360 L340 360 Z" fill={`url(#${id}-ray)`} opacity="0.7" />
      <Bubbles ink={palette.ink} />
      <g strokeLinecap="round" strokeLinejoin="round">
        {MOTIFS[cover.motif](palette)}
      </g>
    </svg>
  )
}

const BUBBLES: Array<[number, number, number]> = [
  [70, 300, 10],
  [104, 254, 5],
  [566, 84, 8],
  [594, 128, 4],
  [528, 306, 6],
  [52, 116, 4],
]

function Bubbles({ ink }: { ink: string }) {
  return (
    <g fill="none" stroke={ink} strokeOpacity="0.35" strokeWidth="1.5">
      {BUBBLES.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </g>
  )
}

const MOTIFS: Record<CoverMotif, (p: PaletteColors) => ReactNode> = {
  // 相框：几张叠放的图片 + 下载徽标（拾图）
  frame: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="4">
      <rect
        x="205"
        y="102"
        width="190"
        height="140"
        rx="14"
        transform="rotate(-8 300 172)"
        opacity="0.35"
      />
      <rect
        x="245"
        y="92"
        width="190"
        height="140"
        rx="14"
        transform="rotate(7 340 162)"
        opacity="0.55"
      />
      <rect x="225" y="110" width="190" height="140" rx="14" fill={p.to} fillOpacity="0.55" />
      <circle cx="270" cy="152" r="14" fill={p.glow} stroke="none" />
      <path d="M238 236 L292 178 L330 214 L356 190 L402 236 Z" fill={p.ink} fillOpacity="0.22" />
      <circle cx="414" cy="252" r="27" fill={p.glow} stroke="none" />
      <path d="M414 238 V262 M403 252 L414 263 L425 252" stroke={p.to} strokeWidth="4.5" />
    </g>
  ),
  // 书本：翻开的书 + 水波（书屿）
  book: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="4">
      <path
        d="M320 128 C290 110 246 108 206 116 L206 250 C246 242 290 244 320 262 Z"
        fill={p.to}
        fillOpacity="0.45"
      />
      <path
        d="M320 128 C350 110 394 108 434 116 L434 250 C394 242 350 244 320 262 Z"
        fill={p.to}
        fillOpacity="0.45"
      />
      <path d="M320 128 V262" opacity="0.6" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} opacity="0.5" strokeWidth="3">
          <path
            d={`M226 ${146 + i * 20} C252 ${140 + i * 20} 280 ${141 + i * 20} ${302 - (i % 2) * 18} ${150 + i * 20}`}
          />
          <path
            d={`M414 ${146 + i * 20} C388 ${140 + i * 20} 360 ${141 + i * 20} ${338 + (i % 2) * 18} ${150 + i * 20}`}
          />
        </g>
      ))}
      <path
        d="M186 292 q22 -12 44 0 t44 0 t44 0 t44 0 t44 0 t44 0"
        stroke={p.glow}
        strokeWidth="4"
      />
      <path
        d="M216 314 q22 -10 44 0 t44 0 t44 0 t44 0 t44 0"
        stroke={p.glow}
        strokeWidth="3"
        opacity="0.5"
      />
    </g>
  ),
  // 座位图：网格中几个被选中的座位（海座）
  seats: (p) => {
    const cols = 7
    const rows = 4
    const selected = new Set([9, 10, 17])
    const booked = new Set([2, 15, 22, 26])
    return (
      <g strokeWidth="3">
        <rect x="200" y="78" width="240" height="10" rx="5" fill={p.ink} opacity="0.45" />
        {Array.from({ length: cols * rows }, (_, i) => {
          const x = 165 + (i % cols) * 46
          const y = 110 + Math.floor(i / cols) * 42
          const isSelected = selected.has(i)
          const isBooked = booked.has(i)
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="34"
              height="28"
              rx="7"
              fill={isSelected ? p.glow : isBooked ? p.ink : 'none'}
              fillOpacity={isSelected ? 1 : isBooked ? 0.28 : 0}
              stroke={isSelected ? p.glow : p.ink}
              strokeOpacity={isSelected ? 1 : 0.6}
            />
          )
        })}
        <path d="M265 162 L272 170 L285 155" fill="none" stroke={p.to} strokeWidth="4" />
      </g>
    )
  },
  // 待办清单 + 闪光（AI 零代码）
  checklist: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="4">
      <rect x="228" y="78" width="184" height="206" rx="18" fill={p.to} fillOpacity="0.5" />
      {[0, 1, 2, 3].map((i) => {
        const y = 108 + i * 44
        const done = i < 2
        return (
          <g key={i}>
            <rect
              x="252"
              y={y}
              width="24"
              height="24"
              rx="6"
              fill={done ? p.glow : 'none'}
              stroke={done ? p.glow : p.ink}
            />
            {done && (
              <path
                d={`M258 ${y + 12} L263 ${y + 17} L271 ${y + 7}`}
                stroke={p.to}
                strokeWidth="3.5"
              />
            )}
            <path d={`M292 ${y + 12} H${[380, 356, 372, 340][i]}`} opacity={done ? 0.45 : 0.8} />
          </g>
        )
      })}
      <path
        d="M432 84 L438 100 L454 106 L438 112 L432 128 L426 112 L410 106 L426 100 Z"
        fill={p.glow}
        stroke="none"
      />
      <path
        d="M200 232 L203 240 L211 243 L203 246 L200 254 L197 246 L189 243 L197 240 Z"
        fill={p.ink}
        stroke="none"
        opacity="0.6"
      />
    </g>
  ),
  // 路线 + 定位针 + 罗盘（MCP 出行助手）
  route: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="5">
      <path
        d="M168 276 C228 176 300 304 362 206 S 452 118 478 112"
        strokeDasharray="2 14"
        stroke={p.glow}
        strokeWidth="6"
      />
      <circle cx="168" cy="276" r="10" fill={p.ink} stroke="none" />
      <path
        d="M480 66 c-15 0 -26 11 -26 25 c0 19 26 41 26 41 s26 -22 26 -41 c0 -14 -11 -25 -26 -25 z"
        fill={p.glow}
        stroke="none"
      />
      <circle cx="480" cy="91" r="8" fill={p.to} stroke="none" />
      <g transform="translate(222 122)" strokeWidth="3" opacity="0.8">
        <circle r="30" />
        <path d="M0 -22 L7 0 L0 22 L-7 0 Z" fill={p.ink} fillOpacity="0.35" />
        <path d="M0 -38 V-32 M0 32 V38 M-38 0 H-32 M32 0 H38" />
      </g>
    </g>
  ),
  // 叠放的文档（PRD / 设计文档）
  docs: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="4">
      <rect
        x="246"
        y="88"
        width="150"
        height="196"
        rx="12"
        transform="rotate(-7 321 186)"
        opacity="0.35"
      />
      <rect
        x="270"
        y="82"
        width="150"
        height="196"
        rx="12"
        transform="rotate(5 345 180)"
        opacity="0.55"
      />
      <rect x="256" y="80" width="150" height="198" rx="12" fill={p.to} fillOpacity="0.6" />
      <rect x="276" y="104" width="64" height="12" rx="6" fill={p.glow} stroke="none" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M276 ${140 + i * 24} H${[386, 370, 380, 350, 372][i]}`}
          strokeWidth="3"
          opacity="0.7"
        />
      ))}
      <circle cx="404" cy="264" r="24" fill={p.glow} stroke="none" />
      <path d="M393 264 L401 272 L416 256" stroke={p.to} strokeWidth="4.5" />
    </g>
  ),
  // 代码括号
  code: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="10">
      <path d="M252 118 L196 180 L252 242" />
      <path d="M388 118 L444 180 L388 242" />
      <path d="M346 106 L294 254" stroke={p.glow} />
      <g strokeWidth="4" opacity="0.45">
        <path d="M180 290 H260" />
        <path d="M276 290 H316" stroke={p.glow} />
        <path d="M332 290 H420" />
      </g>
    </g>
  ),
  // 地球线框 + 上传箭头（部署）
  globe: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="3.5">
      <circle cx="320" cy="176" r="92" fill={p.to} fillOpacity="0.45" />
      <ellipse cx="320" cy="176" rx="40" ry="92" opacity="0.7" />
      <ellipse cx="320" cy="176" rx="72" ry="92" opacity="0.45" />
      <path d="M320 84 V268" opacity="0.7" />
      <path d="M228 176 H412" opacity="0.7" />
      <path d="M236 136 H404 M236 216 H404" opacity="0.5" />
      <circle cx="404" cy="254" r="28" fill={p.glow} stroke="none" />
      <path d="M404 268 V242 M392 253 L404 241 L416 253" stroke={p.to} strokeWidth="4.5" />
    </g>
  ),
  // 层层波浪
  waves: (p) => (
    <g fill="none" stroke={p.ink} strokeWidth="5">
      <path d="M100 160 q30 -22 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" opacity="0.4" />
      <path d="M70 200 q30 -22 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" stroke={p.glow} />
      <path d="M100 240 q30 -22 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" opacity="0.6" />
    </g>
  ),
}
