import { describe, expect, it } from 'vitest'
import {
  applyCommand,
  insertBlock,
  toggleLinePrefix,
  wrapSelection,
} from '../components/markdown-actions'

describe('Markdown 编辑器工具栏', () => {
  it('加粗：包裹选中文字；没有选中时插入占位文字并选中', () => {
    expect(wrapSelection('你好世界', 2, 4, '**', '**', '加粗')).toEqual({
      text: '你好**世界**',
      selectionStart: 4,
      selectionEnd: 6,
    })
    const empty = applyCommand('bold', 'ab', 1, 1)
    expect(empty.text).toBe('a**加粗文字**b')
    expect(empty.text.slice(empty.selectionStart, empty.selectionEnd)).toBe('加粗文字')
  })

  it('标题 / 列表 / 引用按行切换，并替换已有的标记', () => {
    const text = '第一行\n第二行'
    const listed = toggleLinePrefix(text, 0, text.length, '- ')
    expect(listed.text).toBe('- 第一行\n- 第二行')
    expect(toggleLinePrefix(listed.text, 0, listed.text.length, '- ').text).toBe(text)
    expect(applyCommand('h2', listed.text, 0, 0).text).toBe('## 第一行\n- 第二行')
    expect(applyCommand('ol', text, 0, text.length).text).toBe('1. 第一行\n2. 第二行')
  })

  it('链接：选中 URL 部分方便直接粘贴', () => {
    const result = applyCommand('link', '看这里', 0, 3)
    expect(result.text).toBe('[看这里](https://)')
    expect(result.text.slice(result.selectionStart, result.selectionEnd)).toBe('https://')
  })

  it('代码块和表格作为独立的块插入，前后补空行', () => {
    expect(insertBlock('上文', 2, 2, 'BLOCK').text).toBe('上文\n\nBLOCK')
    const code = applyCommand('codeblock', '前\n后', 2, 2)
    expect(code.text).toBe('前\n\n```ts\n代码\n```\n\n后')
    expect(code.text.slice(code.selectionStart, code.selectionEnd)).toBe('代码')
  })
})
