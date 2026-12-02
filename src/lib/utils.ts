/** 浏览器端小工具：复制、下载、邮件链接、slug */

/** 复制文本到剪贴板：优先 Clipboard API，不可用时退回 execCommand */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 权限被拒绝等情况，继续尝试降级方案
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let ok: boolean
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  textarea.remove()
  return ok
}

/** 把数据保存为 JSON 文件下载 */
export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 生成 mailto 链接；换行按 RFC 6068 转成 CRLF */
export function buildMailto(to: string, subject: string, body: string): string {
  const params = new URLSearchParams()
  params.set('subject', subject)
  params.set('body', body.replace(/\r?\n/g, '\r\n'))
  // URLSearchParams 会把空格编码成 +，部分邮件客户端不识别，统一换成 %20
  return `mailto:${to}?${params.toString().replace(/\+/g, '%20')}`
}

/** 用隐藏链接触发 mailto（打开系统邮件客户端） */
export function openMailto(href: string): void {
  const link = document.createElement('a')
  link.href = href
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** 从标题生成 slug：只保留英文字母和数字，中文标题会得到空字符串 */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
}

/** 拼接 className，忽略假值 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
