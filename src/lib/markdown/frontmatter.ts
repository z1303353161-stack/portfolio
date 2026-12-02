/**
 * 极简 frontmatter 解析器（只支持本项目内容文件用到的 YAML 子集）：
 *   key: 字符串 / "带引号的字符串" / 数字 / true|false
 *   key: [a, "b, c"]          行内数组
 *   key:                       块状数组
 *     - 第一项
 *     - 第二项
 * 不引入 gray-matter / js-yaml，避免在浏览器里打包 Node 依赖。
 */

export type FrontmatterValue = string | number | boolean | string[]

export interface ParsedMarkdown {
  data: Record<string, FrontmatterValue>
  content: string
}

function unquote(value: string): string {
  const v = value.trim()
  if (
    v.length >= 2 &&
    ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))
  ) {
    return v.slice(1, -1).replace(/\\"/g, '"').replace(/''/g, "'")
  }
  return v
}

/** 按逗号拆分行内数组，忽略引号内的逗号 */
function splitInlineArray(inner: string): string[] {
  const items: string[] = []
  let current = ''
  let quote: string | null = null
  for (const ch of inner) {
    if (quote) {
      if (ch === quote) quote = null
      current += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
      current += ch
    } else if (ch === ',') {
      items.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  if (current.trim()) items.push(current)
  return items.map(unquote).filter((s) => s.length > 0)
}

export function parseScalar(raw: string): FrontmatterValue {
  const value = raw.trim()
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value)
  if (value.startsWith('[') && value.endsWith(']')) return splitInlineArray(value.slice(1, -1))
  return unquote(value)
}

export function parseFrontmatter(raw: string): ParsedMarkdown {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (!text.startsWith('---\n')) return { data: {}, content: text }
  const end = text.indexOf('\n---', 3)
  if (end === -1) return { data: {}, content: text }

  const header = text.slice(4, end)
  // 去掉结束分隔线所在行剩余部分以及正文前的空行
  const content = text.slice(end + 4).replace(/^(?:[ \t]*\n)+/, '')
  const data: Record<string, FrontmatterValue> = {}
  let listKey: string | null = null

  for (const line of header.split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const listItem = line.match(/^\s+-\s+(.*)$/)
    if (listItem && listKey) {
      ;(data[listKey] as string[]).push(unquote(listItem[1]))
      continue
    }
    const pair = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
    if (!pair) continue
    const [, key, value] = pair
    if (value.trim() === '') {
      // 值为空：可能是块状数组的开始
      data[key] = []
      listKey = key
    } else {
      data[key] = parseScalar(value)
      listKey = null
    }
  }
  return { data, content }
}

/* ---------- 读取字段的小工具（把 unknown 收窄为期望类型） ---------- */

export function fmString(
  data: Record<string, FrontmatterValue>,
  key: string,
  fallback = '',
): string {
  const value = data[key]
  if (value === undefined || Array.isArray(value)) return fallback
  return String(value)
}

export function fmBoolean(
  data: Record<string, FrontmatterValue>,
  key: string,
  fallback: boolean,
): boolean {
  const value = data[key]
  return typeof value === 'boolean' ? value : fallback
}

export function fmNumber(
  data: Record<string, FrontmatterValue>,
  key: string,
  fallback: number,
): number {
  const value = data[key]
  return typeof value === 'number' ? value : fallback
}

export function fmArray(data: Record<string, FrontmatterValue>, key: string): string[] {
  const value = data[key]
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value) return [value]
  return []
}
