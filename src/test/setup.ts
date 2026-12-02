import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { resetDbCacheForTests } from '@/api/db'
import { resetStorageBackendForTests } from '@/api/storage'
import { overrideSeedForTests } from '@/data/seed'

/* ---------- jsdom 没有实现的浏览器 API ---------- */

// 媒体查询：默认「宽屏、不减少动态效果」
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  })
}

// Canvas 背景在测试中不需要真正绘制
HTMLCanvasElement.prototype.getContext = (() =>
  null) as typeof HTMLCanvasElement.prototype.getContext

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  resetDbCacheForTests()
  resetStorageBackendForTests()
  overrideSeedForTests(null)
})
