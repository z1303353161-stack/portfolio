---
title: 书屿 BookIsle
subtitle: 基于 Electron 的本地电子书阅读器
summary: 一个桌面端的本地电子书阅读器：导入 TXT 和 EPUB 文件后在书架中管理，阅读时支持目录跳转、主题切换、阅读进度自动保存、书签和书内搜索。
period: 2026-10
tags: [Electron, JavaScript, EPUB, 桌面应用]
highlights:
  - 导入 TXT / EPUB 文件，在书架中统一管理
  - 目录跳转与多种阅读主题
  - 自动保存阅读进度，再次打开时回到上次的位置
  - 书签与书内搜索
repoUrl: ""
demoUrl: ""
coverMotif: book
coverPalette: sunlit
featured: true
order: 2
---

## 做了什么

书屿 BookIsle 是一个用 Electron 做的本地电子书阅读器，打开本地的 TXT、EPUB 文件就能阅读，不依赖网络。

## 主要功能

- **书架**：导入 TXT、EPUB 文件，显示书名和阅读进度
- **目录**：按章节跳转
- **主题**：多种阅读配色，适应白天和夜间
- **进度**：自动保存阅读位置，重新打开书时恢复
- **书签**：在任意位置添加书签，随时跳回
- **搜索**：在当前书中查找关键词

## 实现思路

- **进程分工**：Electron 的主进程负责文件读写，渲染进程负责界面；两者通过 preload 脚本暴露的有限接口通信，渲染进程不直接接触 Node.js 的文件系统。
- **两种格式**：TXT 没有结构信息，目录需要根据章节标题（如「第一章」）切分出来；EPUB 本质上是一个 ZIP 包，里面是 XHTML 章节和目录文件。
- **进度保存**：不能简单记录滚动条位置，因为字号、窗口大小一变，排版就变了。具体设计整理在博客[《Electron 阅读器的阅读进度保存与恢复设计》](/blog/electron-reader-progress)。

## 涉及的知识点

- Electron 主进程 / 渲染进程 / preload 的职责划分与 IPC 通信
- 本地文件读取、应用数据目录的使用
- 长文本的分章与渲染
