/**
 * Markdown 编辑器工具栏的文本操作（纯函数，便于测试）。
 * 输入：全文 + 选区；输出：新全文 + 新选区。
 */
export interface EditResult {
  text: string
  selectionStart: number
  selectionEnd: number
}

/** 用前后缀包裹选中文字；没有选中时插入占位文字并选中它，方便直接输入 */
export function wrapSelection(
  text: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder: string,
): EditResult {
  const selected = text.slice(start, end) || placeholder
  const next = text.slice(0, start) + before + selected + after + text.slice(end)
  const selectionStart = start + before.length
  return { text: next, selectionStart, selectionEnd: selectionStart + selected.length }
}

/** 给选区覆盖的每一行加前缀（标题、列表、引用）；已有相同前缀时去掉，实现切换 */
export function toggleLinePrefix(
  text: string,
  start: number,
  end: number,
  prefix: string | ((index: number) => string),
): EditResult {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1
  const lineEndIndex = text.indexOf('\n', end)
  const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex
  const lines = text.slice(lineStart, lineEnd).split('\n')
  const prefixes = lines.map((_, i) => (typeof prefix === 'function' ? prefix(i) : prefix))
  const allPrefixed = lines.every((line, i) => line.startsWith(prefixes[i]))
  const updated = lines.map((line, i) => {
    // 先去掉已有的标题 / 列表 / 引用标记，避免叠加成「## - 文字」
    const bare = line.replace(/^(#{1,6} |[-*] |\d+\. |> )/, '')
    return allPrefixed ? bare : prefixes[i] + bare
  })
  const block = updated.join('\n')
  return {
    text: text.slice(0, lineStart) + block + text.slice(lineEnd),
    selectionStart: lineStart,
    selectionEnd: lineStart + block.length,
  }
}

/** 插入一个独立的块（代码块、表格），保证前后有空行 */
export function insertBlock(
  text: string,
  start: number,
  end: number,
  block: string,
  selectFrom = 0,
  selectLength = 0,
): EditResult {
  const before = text.slice(0, start)
  const after = text.slice(end)
  const leading =
    before.length === 0 || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  const trailing =
    after.startsWith('\n\n') || after.length === 0 ? '' : after.startsWith('\n') ? '\n' : '\n\n'
  const next = before + leading + block + trailing + after
  const blockStart = before.length + leading.length
  return {
    text: next,
    selectionStart: blockStart + selectFrom,
    selectionEnd: blockStart + selectFrom + selectLength,
  }
}

export type MarkdownCommand =
  'h2' | 'h3' | 'bold' | 'italic' | 'code' | 'codeblock' | 'link' | 'ul' | 'ol' | 'quote' | 'table'

export function applyCommand(
  command: MarkdownCommand,
  text: string,
  start: number,
  end: number,
): EditResult {
  switch (command) {
    case 'h2':
      return toggleLinePrefix(text, start, end, '## ')
    case 'h3':
      return toggleLinePrefix(text, start, end, '### ')
    case 'bold':
      return wrapSelection(text, start, end, '**', '**', '加粗文字')
    case 'italic':
      return wrapSelection(text, start, end, '*', '*', '斜体文字')
    case 'code':
      return wrapSelection(text, start, end, '`', '`', 'code')
    case 'link': {
      const selected = text.slice(start, end) || '链接文字'
      const inserted = `[${selected}](https://)`
      const next = text.slice(0, start) + inserted + text.slice(end)
      // 选中 URL 部分，直接粘贴地址即可
      const urlStart = start + selected.length + 3
      return { text: next, selectionStart: urlStart, selectionEnd: urlStart + 'https://'.length }
    }
    case 'ul':
      return toggleLinePrefix(text, start, end, '- ')
    case 'ol':
      return toggleLinePrefix(text, start, end, (i) => `${i + 1}. `)
    case 'quote':
      return toggleLinePrefix(text, start, end, '> ')
    case 'codeblock': {
      const selected = text.slice(start, end)
      const body = selected || '代码'
      const block = '```ts\n' + body + '\n```'
      return insertBlock(text, start, end, block, 6, body.length)
    }
    case 'table': {
      const block = '| 列 1 | 列 2 |\n|---|---|\n| 内容 | 内容 |'
      return insertBlock(text, start, end, block, 2, 3)
    }
  }
}
