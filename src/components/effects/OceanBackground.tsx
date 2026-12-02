import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery'
import { OceanScene } from './ocean-scene'

/**
 * 全屏 Canvas 深海背景（气泡 + 浮游光点）。
 * - 开启「减少动态效果」时只绘制一帧静态画面；
 * - 标签页不可见时暂停；窗口尺寸变化时节流重建；
 * - 固定在内容后面，不响应鼠标，读屏软件忽略。
 */
export function OceanBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const scene = new OceanScene(canvas, ctx)
    scene.resize(window.innerWidth, window.innerHeight)

    let frame = 0
    let last = 0
    const loop = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
      last = now
      scene.step(dt)
      frame = requestAnimationFrame(loop)
    }
    const start = () => {
      if (reducedMotion || frame) return
      last = 0
      frame = requestAnimationFrame(loop)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    if (reducedMotion) scene.draw()
    else start()

    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        scene.resize(window.innerWidth, window.innerHeight)
        scene.draw()
      }, 150)
    }
    const onVisibility = () => (document.hidden ? stop() : start())

    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full print:hidden"
    />
  )
}
