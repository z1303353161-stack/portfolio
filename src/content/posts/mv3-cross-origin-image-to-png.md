---
title: Chrome MV3 扩展里把跨域图片转成 PNG 的几种做法
date: 2026-10-16
summary: 电商图片大多来自 CDN 域名，直接画到 Canvas 上再导出会触发「画布污染」。整理在 Manifest V3 扩展中可行的几种方案、各自的限制，以及批量下载时的注意事项。
tags: [Chrome 扩展, Manifest V3, Canvas, JavaScript]
coverMotif: frame
coverPalette: glacier
published: true
---

拾图 PicPick 有一个需求：把商品详情页里的 JPG、WebP 图片统一转成 PNG 再下载。浏览器里转格式，最直接的办法是把图片画到 Canvas 上再导出。但只要图片和页面不同源，这条路就会直接报错：

## 问题：被污染的画布

```js
const img = new Image()
img.src = 'https://img.example-cdn.com/item/123.webp' // 与当前页面不同源
await img.decode()

const canvas = document.createElement('canvas')
canvas.width = img.naturalWidth
canvas.height = img.naturalHeight
canvas.getContext('2d').drawImage(img, 0, 0)
canvas.toBlob((blob) => console.log(blob), 'image/png')
// SecurityError: Tainted canvases may not be exported.
```

原因是浏览器的同源策略：把一张**没有经过 CORS 授权**的跨域图片画到 Canvas 上，画布会被标记为「已污染」（tainted），之后调用 `toBlob`、`toDataURL`、`getImageData` 都会抛出 `SecurityError`。这是为了防止网页借助 Canvas 读取其他网站的图片内容。

电商图片基本都放在独立的 CDN 域名上，所以这个问题绕不开。下面是几种可行的做法。

## 方案一：crossOrigin="anonymous"

```js
img.crossOrigin = 'anonymous'
```

设置后浏览器会以 CORS 模式请求图片：服务器返回了允许跨域的响应头（`Access-Control-Allow-Origin`），图片才能加载成功，画布也不会被污染；否则图片直接加载失败。

**限制**：完全取决于图片服务器的配置，扩展这边无法控制，不适合作为主方案。

## 方案二：在扩展页面里 fetch，再交给 Canvas

MV3 中，**内容脚本**发起的跨域请求和网页自身一样受 CORS 限制；而扩展自己的页面（例如弹出页、结果页）和 Service Worker，只要在 manifest 里声明了对应的 `host_permissions`，就可以直接请求这些域名。

```json
{
  "manifest_version": 3,
  "permissions": ["downloads"],
  "host_permissions": ["https://*.example-cdn.com/*"]
}
```

`host_permissions` 里填的是图片实际所在的域名，可以在详情页的开发者工具里查看图片请求确定。拿到二进制数据后，用 `createImageBitmap` 解码，再用 `OffscreenCanvas` 导出：

```js
async function toPngBlob(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`下载失败：${response.status}`)
  // 由自己获取的 Blob 生成的位图不会污染画布
  const bitmap = await createImageBitmap(await response.blob())
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  canvas.getContext('2d').drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvas.convertToBlob({ type: 'image/png' })
}
```

数据是我们自己读到的，画布不会被污染。`createImageBitmap` 支持 JPG、PNG、WebP 等常见格式。这也是比较推荐的分工：内容脚本只负责收集图片地址，下载和转换放在扩展页面里完成。

## 方案三：在 Service Worker 里转换

Service Worker 没有 DOM，但同样可以使用 `fetch`、`createImageBitmap` 和 `OffscreenCanvas`，上面的 `toPngBlob` 可以原样运行。需要注意两点。

**一是 Service Worker 中没有 `URL.createObjectURL`**，调用 `chrome.downloads.download` 时可以把 Blob 转成 data URL：

```js
async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  // 分段拼接，避免参数过多导致栈溢出
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return `data:${blob.type};base64,${btoa(binary)}`
}

const png = await toPngBlob(url)
await chrome.downloads.download({ url: await blobToDataUrl(png), filename: 'picpick/001.png' })
```

**二是扩展的消息只能传可以 JSON 序列化的数据**。`chrome.runtime.sendMessage` 不能直接传 Blob 或 ArrayBuffer，所以尽量在同一个环境里完成「获取 → 转换 → 保存」，消息里只传图片地址。另外，MV3 的 Service Worker 空闲一段时间后会被浏览器终止，耗时很长的批量任务更适合放在扩展页面里做。

## 方案四：不转换，直接下载原图

```js
chrome.downloads.download({ url: imageUrl })
```

下载 API 不是脚本读取图片内容，不受 CORS 限制，实现最简单。**限制**：格式保持原样，满足不了「统一转 PNG」；脚本也拿不到图片数据，没法打包 ZIP。

## 对比

| 方案 | 依赖服务器 CORS | 能转 PNG | 能打包 ZIP | 适合场景 |
|---|---|---|---|---|
| crossOrigin | 是 | 是 | 是 | 图片服务器允许跨域 |
| 扩展页面 fetch | 否 | 是 | 是 | 有界面的批量处理（推荐） |
| Service Worker | 否 | 是 | 是 | 无界面的后台处理 |
| 直接下载 | 否 | 否 | 否 | 只要原图 |

## 批量处理的小提醒

一次几十张图片时，不要用 `Promise.all` 一口气全部发出去，也不要让一张失败导致整批失败。可以限制并发数，并单独记录每张的结果：

```js
async function mapWithLimit(items, limit, task) {
  const results = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const index = next++
      try {
        results[index] = { ok: true, value: await task(items[index], index) }
      } catch (error) {
        results[index] = { ok: false, error }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

const results = await mapWithLimit(urls, 4, toPngBlob)
const failed = results.filter((r) => !r.ok).length
```

成功的图片照常打包，失败的列出来让用户重试。

## 小结

跨域图片转格式的关键，是**让图片数据由扩展自己获取**：声明 `host_permissions`，在扩展页面或 Service Worker 里 fetch，再用 `createImageBitmap` + `OffscreenCanvas` 导出 PNG。内容脚本只做它擅长的事——在页面里找到图片地址。
