---
title: Electron 阅读器的阅读进度保存与恢复设计
date: 2026-10-23
summary: 阅读进度看起来只是「记住读到哪」，但字号、窗口大小一变，按像素记录的位置就不准了。整理在 Electron 阅读器里表示、保存和恢复阅读位置的一套思路。
tags: [Electron, 阅读器, 数据持久化, JavaScript]
coverMotif: book
coverPalette: kelp
published: true
---

阅读器最基本的体验之一，是关掉再打开时能回到上次读到的地方。最容易想到的做法是保存滚动条位置 `scrollTop`，但它很脆弱：调大字号、拉宽窗口、换一套主题，排版都会变，同一个 `scrollTop` 对应的已经不是同一段文字了。

所以设计的起点是：**用「内容中的位置」而不是「屏幕上的位置」来表示进度**。

## 位置怎么表示

两种格式分开处理：

- **TXT**：先按章节标题切分成章节，位置记为「第几章 + 章内字符偏移」。字符偏移和排版无关，字号怎么变都能定位回同一段。
- **EPUB**：EPUB 有标准的位置表示法 CFI（EPUB Canonical Fragment Identifier），形如 `epubcfi(/6/4!/4/2/1:0)`，可以精确指向某一章里的某个字符。以 epub.js 为例，翻页时它会给出当前位置的 CFI。

统一成一个数据结构：

```ts
interface ReadingProgress {
  bookId: string // 书的唯一标识
  format: 'txt' | 'epub'
  chapterIndex: number // TXT：当前章节
  offset: number // TXT：章内字符偏移
  cfi?: string // EPUB：当前位置的 CFI
  percentage: number // 0~1，书架上显示进度条用
  updatedAt: number
}
```

## 书的标识：不要用文件路径

用文件路径当 key 最省事，但文件被移动或改名后进度就丢了。更稳妥的是用文件内容的哈希，同一本书无论放在哪里都能对上：

```js
const { createHash } = require('node:crypto')
const fs = require('node:fs')

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    fs.createReadStream(filePath)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject)
  })
}
```

流式读取，大文件也不会一次性占用大量内存。哈希只在导入时计算一次，存进书架数据里。

## 存在哪里：主进程负责写文件

开启 `contextIsolation` 后，渲染进程不直接使用 Node.js 的 `fs`。通过 preload 暴露两个有限的方法：

```js
// preload.js
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('progressApi', {
  load: (bookId) => ipcRenderer.invoke('progress:load', bookId),
  save: (progress) => ipcRenderer.invoke('progress:save', progress),
})
```

主进程把所有书的进度存在应用数据目录 `app.getPath('userData')` 下的一个 JSON 文件里：

```js
// main.js
const { app, ipcMain } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')

const file = () => path.join(app.getPath('userData'), 'progress.json')
let cache = null
let writing = Promise.resolve()

async function readAll() {
  if (!cache) {
    try {
      cache = JSON.parse(await fs.readFile(file(), 'utf8'))
    } catch {
      cache = {} // 第一次运行或文件损坏
    }
  }
  return cache
}

async function writeAtomic(data) {
  const tmp = `${file()}.tmp`
  await fs.writeFile(tmp, JSON.stringify(data))
  await fs.rename(tmp, file()) // 先写临时文件再改名，写到一半崩溃也不会损坏原文件
}

ipcMain.handle('progress:load', async (_event, bookId) => (await readAll())[bookId] ?? null)

ipcMain.handle('progress:save', async (_event, progress) => {
  const all = await readAll()
  all[progress.bookId] = progress
  // 串行写入，避免两次保存交错
  writing = writing.catch(() => {}).then(() => writeAtomic(all))
  return writing
})
```

这里有两个细节：内存里保留一份缓存，避免每次保存都重新读文件；写入排成队列并「先写临时文件再改名」，防止并发写入或中途崩溃把文件写坏。

## 什么时候保存：防抖 + 关键时机

阅读时滚动和翻页非常频繁，每次都写文件没有必要。用防抖：停止翻动一小段时间后再保存。

```js
function debounce(fn, wait) {
  let timer
  const debounced = (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
  debounced.flush = (...args) => {
    clearTimeout(timer)
    fn(...args)
  }
  return debounced
}

const saveProgress = debounce((progress) => window.progressApi.save(progress), 800)
```

防抖间隔不宜太长：关闭窗口时，最后一次异步保存不一定来得及完成。另外在切换章节、返回书架这类明确的时机调用 `saveProgress.flush(...)` 立即保存。

## 恢复：先排版，再定位

恢复的顺序很重要：**先把内容渲染出来，再跳到保存的位置**，否则位置算出来是错的。

EPUB 用 epub.js 时比较直接，`display` 可以接收 CFI：

```js
const saved = await window.progressApi.load(bookId)
await rendition.display(saved?.cfi) // 没有记录时从头开始

rendition.on('relocated', (location) => {
  saveProgress({
    bookId,
    format: 'epub',
    chapterIndex: 0,
    offset: 0,
    cfi: location.start.cfi,
    percentage: location.start.percentage, // 需要先调用 book.locations.generate()
    updatedAt: Date.now(),
  })
})
```

TXT 渲染章节时，给每个段落记下它在章节里的起始偏移（例如 `data-offset`），恢复时找到偏移量不超过保存值的最后一个段落：

```js
function scrollToOffset(container, offset) {
  let target = null
  for (const p of container.querySelectorAll('p[data-offset]')) {
    if (Number(p.dataset.offset) > offset) break
    target = p
  }
  target?.scrollIntoView({ block: 'start' })
}
```

保存时反过来，取视口顶部第一个可见段落的偏移即可。

## 书签可以复用同一套位置

书签本质上就是「由用户手动保存的位置」，可以直接复用上面的结构：

```ts
interface Bookmark {
  id: string
  bookId: string
  position: Pick<ReadingProgress, 'chapterIndex' | 'offset' | 'cfi'>
  excerpt: string // 书签处的一小段文字，方便在列表里辨认
  createdAt: number
}
```

跳转到书签和恢复阅读进度走的是同一个定位函数，逻辑只需要写一遍。两者的区别在于：进度每本书只有一条，会被不断覆盖；书签可以有很多条，由用户主动添加和删除。删除一本书时，记得把它的进度和书签一起清理掉。

## 小结

- 进度用**内容位置**表示：TXT 是章节 + 字符偏移，EPUB 是 CFI。
- 书的标识用**内容哈希**，不依赖文件路径。
- 读写交给**主进程**，写文件用「临时文件 + 改名」，并串行化。
- 保存用**防抖**，在关键时机立即保存；恢复时**先渲染再定位**。
- 书签复用同一套位置表示，定位逻辑只写一次。
