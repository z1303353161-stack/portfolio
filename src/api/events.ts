/**
 * 数据变更事件：API 写入成功后广播，前台的 SiteDataProvider 收到后重新加载，
 * 所以在后台改完内容切回前台能立刻看到。另一个标签页的修改通过浏览器的 storage 事件同步过来。
 */
import { STORAGE_PREFIX } from './storage'

export type DataScope =
  'profile' | 'skills' | 'projects' | 'posts' | 'messages' | 'settings' | 'auth' | 'all'

const target = new EventTarget()

export function emitChange(scope: DataScope): void {
  target.dispatchEvent(new CustomEvent<DataScope>('change', { detail: scope }))
}

export function subscribe(listener: (scope: DataScope) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<DataScope>).detail)
  target.addEventListener('change', handler)
  return () => target.removeEventListener('change', handler)
}

const KEY_SCOPES: Record<string, DataScope> = {
  profile: 'profile',
  skills: 'skills',
  projects: 'projects',
  posts: 'posts',
  messages: 'messages',
  settings: 'settings',
  token: 'auth',
  sessions: 'auth',
  credentials: 'auth',
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    // key 为 null 表示另一个标签页执行了 localStorage.clear()
    if (event.key === null) {
      emitChange('all')
      return
    }
    if (!event.key.startsWith(STORAGE_PREFIX)) return
    const scope = KEY_SCOPES[event.key.slice(STORAGE_PREFIX.length)]
    if (scope) emitChange(scope)
  })
}
