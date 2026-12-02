---
title: 拾图 PicPick
subtitle: Chrome 电商图片提取下载插件 + 静态官网
summary: 一个 Manifest V3 的 Chrome 扩展：在淘宝、京东、拼多多的商品详情页一键提取商品图片，勾选后批量转成 PNG 下载，多张图片打包成 ZIP。配套一个部署在 GitHub Pages 上的静态官网。
period: 2026-10
tags: [Chrome 扩展, Manifest V3, JavaScript, Canvas, GitHub Pages]
highlights:
  - 支持淘宝、京东、拼多多商品详情页，一键提取页面里的商品图片
  - 在结果页预览图片，勾选需要的图片
  - 选中的图片统一转换为 PNG，多张打包成 ZIP 下载
  - 配套静态官网介绍功能和安装方式，部署在 GitHub Pages
repoUrl: ""
demoUrl: ""
coverMotif: frame
coverPalette: lagoon
featured: true
order: 1
---

## 做了什么

拾图 PicPick 是 AI 编程实训中的一个项目：一个基于 Manifest V3 的 Chrome 扩展，用来从电商商品详情页里批量拿到商品图片。手动保存图片时需要一张张右键另存，格式也是 JPG、WebP 混在一起；这个插件把「找图 → 选图 → 转格式 → 下载」合成了一次操作。

## 主要功能

- 在淘宝、京东、拼多多的商品详情页提取图片
- 结果页集中预览，勾选需要的图片
- 选中的图片统一转成 PNG；单张直接下载，多张打包成 ZIP
- 一个介绍插件的静态官网，部署在 GitHub Pages

## 实现思路

- **收集图片地址**：在详情页中读取图片元素的地址（包括懒加载常用的自定义属性），去重并过滤掉图标等小图。
- **格式转换**：图片来自电商的 CDN 域名，直接画到页面的 Canvas 上会被浏览器判定为跨域「污染」，无法导出。所以转换放在扩展自己的环境里完成：先以二进制形式获取图片，再借助 Canvas 导出 PNG。几种做法的对比整理在博客[《Chrome MV3 扩展里把跨域图片转成 PNG 的几种做法》](/blog/mv3-cross-origin-image-to-png)里。
- **打包下载**：多张图片打包成一个 ZIP 文件后保存。
- **官网**：纯静态页面，部署过程记录在[《第一次把静态网站部署到 GitHub Pages》](/blog/first-deploy-to-github-pages)。

## 涉及的知识点

| 知识点 | 用在哪里 |
|---|---|
| MV3 的内容脚本、Service Worker、扩展页面分工 | 页面内收集图片，扩展环境里处理图片 |
| `host_permissions` | 允许扩展跨域获取图片 |
| Canvas 导出图片 | WebP / JPG 转 PNG |
| Blob 与文件下载 | 单张下载与 ZIP 打包 |
