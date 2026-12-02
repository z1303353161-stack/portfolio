/**
 * 统一接口层。页面和组件只通过 `api` 读写数据。
 *
 * 当前实现基于 localStorage（模拟后端）；以后接入真实后端时，保持这些方法的签名不变，
 * 把各模块内部的 readContent / writeContent 换成 fetch 请求即可，页面代码无需修改。
 */
import { authApi } from './auth'
import { backupApi } from './backup'
import { messagesApi } from './messages'
import { postsApi } from './posts'
import { profileApi } from './profile'
import { projectsApi } from './projects'
import { settingsApi } from './settings'
import { skillsApi } from './skills'
import { systemApi } from './system'

export const api = {
  auth: authApi,
  profile: profileApi,
  skills: skillsApi,
  projects: projectsApi,
  posts: postsApi,
  messages: messagesApi,
  settings: settingsApi,
  backup: backupApi,
  system: systemApi,
}

export { ApiError, errorMessage, isApiError } from './errors'
export type { ApiErrorCode } from './errors'
export { subscribe } from './events'
export type { DataScope } from './events'
