/** 懒加载页面时的占位：一个缓慢上浮的气泡，读屏软件读到「加载中」 */
export function PageLoader({ label = '加载中' }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center">
      <span className="relative flex size-10 items-center justify-center" aria-hidden="true">
        <span className="absolute inset-0 animate-ping rounded-full border border-accent/40 motion-reduce:animate-none" />
        <span className="size-3 rounded-full bg-accent/80" />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  )
}
