/**
 * 深海背景的绘制逻辑（与 React 无关，便于单独阅读）：
 * - 气泡：描边圆 + 高光，缓慢上浮并左右摆动，越小越慢越淡（营造纵深）；
 * - 浮游光点：预渲染的发光贴图，缓慢漂移并闪烁。
 * 用时间差驱动，帧率高低都保持同样的速度。
 */

interface Bubble {
  baseX: number
  y: number
  r: number
  speed: number
  swayAmp: number
  swayFreq: number
  phase: number
  alpha: number
}

interface Mote {
  x: number
  y: number
  size: number
  vx: number
  vy: number
  twinkle: number
  phase: number
  alpha: number
}

/** 按屏幕宽度分档：手机明显减少粒子 */
export function particleBudget(width: number): { bubbles: number; motes: number } {
  if (width < 640) return { bubbles: 12, motes: 26 }
  if (width < 1024) return { bubbles: 22, motes: 46 }
  return { bubbles: 34, motes: 72 }
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

function createBubble(width: number, height: number, anywhere: boolean): Bubble {
  const r = rand(1.5, 7.5)
  const depth = (r - 1.5) / 6 // 0（远）~ 1（近）
  return {
    baseX: rand(0, width),
    y: anywhere ? rand(0, height) : height + r * 2 + rand(0, 80),
    r,
    speed: 10 + depth * 26, // px/s
    swayAmp: rand(4, 14),
    swayFreq: rand(0.25, 0.6),
    phase: rand(0, Math.PI * 2),
    alpha: 0.18 + depth * 0.32,
  }
}

function createMote(width: number, height: number): Mote {
  return {
    x: rand(0, width),
    y: rand(0, height),
    size: rand(5, 14),
    vx: rand(-3, 3),
    vy: rand(-6, -1.5),
    twinkle: rand(0.4, 1.2),
    phase: rand(0, Math.PI * 2),
    alpha: rand(0.25, 0.7),
  }
}

/** 预渲染一个柔和发光的小光点，绘制时只需 drawImage，比 shadowBlur 便宜得多 */
function createGlowSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 32
  const ctx = sprite.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    gradient.addColorStop(0, 'rgba(204, 251, 241, 1)')
    gradient.addColorStop(0.3, 'rgba(94, 234, 212, 0.55)')
    gradient.addColorStop(1, 'rgba(94, 234, 212, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 32, 32)
  }
  return sprite
}

export class OceanScene {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private sprite = createGlowSprite()
  private bubbles: Bubble[] = []
  private motes: Mote[] = []
  private width = 0
  private height = 0
  private time = 0

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas
    this.ctx = ctx
  }

  /** 尺寸变化时调整画布与粒子数量；已有粒子保留位置，避免画面跳动 */
  resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.canvas.width = Math.round(width * dpr)
    this.canvas.height = Math.round(height * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.width = width
    this.height = height

    const budget = particleBudget(width)
    this.bubbles = this.bubbles.slice(0, budget.bubbles)
    while (this.bubbles.length < budget.bubbles)
      this.bubbles.push(createBubble(width, height, true))
    this.motes = this.motes.slice(0, budget.motes)
    while (this.motes.length < budget.motes) this.motes.push(createMote(width, height))
    for (const bubble of this.bubbles) bubble.baseX = Math.min(bubble.baseX, width)
  }

  /** 推进 dt 秒并绘制一帧 */
  step(dt: number): void {
    this.time += dt
    const { width, height } = this

    for (let i = 0; i < this.bubbles.length; i++) {
      const bubble = this.bubbles[i]
      bubble.y -= bubble.speed * dt
      if (bubble.y < -bubble.r * 3) this.bubbles[i] = createBubble(width, height, false)
    }
    for (const mote of this.motes) {
      mote.x += mote.vx * dt
      mote.y += mote.vy * dt
      if (mote.y < -20) mote.y = height + 20
      if (mote.x < -20) mote.x = width + 20
      if (mote.x > width + 20) mote.x = -20
    }
    this.draw()
  }

  draw(): void {
    const { ctx, time } = this
    ctx.clearRect(0, 0, this.width, this.height)

    // 浮游光点
    for (const mote of this.motes) {
      const flicker = 0.55 + 0.45 * Math.sin(time * mote.twinkle + mote.phase)
      ctx.globalAlpha = mote.alpha * flicker
      ctx.drawImage(
        this.sprite,
        mote.x - mote.size / 2,
        mote.y - mote.size / 2,
        mote.size,
        mote.size,
      )
    }

    // 气泡
    ctx.lineWidth = 1
    for (const bubble of this.bubbles) {
      const x = bubble.baseX + Math.sin(time * bubble.swayFreq + bubble.phase) * bubble.swayAmp
      ctx.globalAlpha = bubble.alpha
      ctx.strokeStyle = 'rgba(214, 240, 248, 0.9)'
      ctx.fillStyle = 'rgba(94, 234, 212, 0.06)'
      ctx.beginPath()
      ctx.arc(x, bubble.y, bubble.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      if (bubble.r > 3) {
        ctx.globalAlpha = bubble.alpha * 1.4
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
        ctx.beginPath()
        ctx.arc(x - bubble.r * 0.35, bubble.y - bubble.r * 0.35, bubble.r * 0.22, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }
}
