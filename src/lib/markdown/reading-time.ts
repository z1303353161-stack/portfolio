/**
 * 阅读时长估算：中文按每分钟 400 字、英文单词（含代码中的标识符）按每分钟 200 个计算，至少 1 分钟。
 */

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g
const LATIN_WORD = /[A-Za-z0-9_]+(?:['’-][A-Za-z0-9_]+)*/g

export function countWords(markdown: string): { cjk: number; latin: number } {
  const cjk = markdown.match(CJK)?.length ?? 0
  const latin = markdown.replace(CJK, ' ').match(LATIN_WORD)?.length ?? 0
  return { cjk, latin }
}

export function readingMinutes(markdown: string): number {
  const { cjk, latin } = countWords(markdown)
  return Math.max(1, Math.ceil(cjk / 400 + latin / 200))
}

/** 后台编辑器显示的「字数」：中文字符数 + 英文单词数 */
export function wordCount(markdown: string): number {
  const { cjk, latin } = countWords(markdown)
  return cjk + latin
}
