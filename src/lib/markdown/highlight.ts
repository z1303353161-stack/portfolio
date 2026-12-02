/**
 * 代码高亮 rehype 插件：用 lowlight（highlight.js 的语法定义）把 <pre><code class="language-xx"> 转成高亮节点。
 * 只注册本站会用到的语言，避免把 highlight.js 的全部语言打进包里。
 */
import type { Element, ElementContent, Root } from 'hast'
import { toString } from 'hast-util-to-string'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import ini from 'highlight.js/lib/languages/ini'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import { createLowlight } from 'lowlight'
import { visit } from 'unist-util-visit'

const lowlight = createLowlight({
  bash,
  css,
  diff,
  ini,
  javascript,
  json,
  markdown,
  python,
  sql,
  typescript,
  xml,
  yaml,
})

lowlight.registerAlias({
  bash: ['sh', 'shell', 'zsh', 'console'],
  javascript: ['js', 'jsx', 'mjs', 'cjs'],
  typescript: ['ts', 'tsx', 'mts'],
  xml: ['html', 'vue', 'svg'],
  python: ['py'],
  yaml: ['yml'],
  markdown: ['md'],
  ini: ['toml', 'properties', 'env'],
  json: ['jsonc'],
})

/** 从 className 中取出 language-xxx 的语言名 */
export function getLanguage(node: Element): string | undefined {
  const className = node.properties?.className
  const classes = Array.isArray(className) ? className : []
  for (const name of classes) {
    const value = String(name)
    if (value.startsWith('language-')) return value.slice('language-'.length).toLowerCase()
  }
  return undefined
}

export function isLanguageSupported(language: string): boolean {
  return lowlight.registered(language)
}

export default function rehypeHighlightCode() {
  return (tree: Root) => {
    visit(tree, 'element', (node, _index, parent) => {
      if (
        node.tagName !== 'code' ||
        !parent ||
        parent.type !== 'element' ||
        parent.tagName !== 'pre'
      ) {
        return
      }
      const language = getLanguage(node)
      if (!language || !lowlight.registered(language)) return
      const result = lowlight.highlight(language, toString(node))
      node.children = result.children as ElementContent[]
      const className = Array.isArray(node.properties.className) ? node.properties.className : []
      node.properties.className = [...className, 'hljs']
    })
  }
}
