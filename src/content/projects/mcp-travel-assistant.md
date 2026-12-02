---
title: MCP 出行助手页面
subtitle: 在 Claude Code 中接入 MCP 服务生成的出行规划网页
summary: 在 Claude Code 中配置 MCP 服务，让 AI 在对话中调用外部工具获取信息，再把结果整理成一份出行规划网页。重点是理解 MCP 的工作方式：工具由 MCP 服务提供，由 AI 决定何时调用。
period: 2026-10
tags: [Claude Code, MCP, 工具调用, HTML]
highlights:
  - 在 Claude Code 中添加并启用 MCP 服务
  - 由 AI 调用 MCP 工具获取出行相关信息
  - 把结果整理成结构清晰的出行规划网页
repoUrl: ""
demoUrl: ""
coverMotif: route
coverPalette: reef
featured: false
order: 5
---

## 做了什么

MCP（Model Context Protocol）是一种让 AI 应用接入外部工具和数据的协议。这个练习在 Claude Code 中接入 MCP 服务，让 AI 在对话里调用工具拿到出行相关的信息，再生成一个出行规划网页。

## 过程

1. **接入 MCP 服务**：在 Claude Code 中添加 MCP 服务配置，确认工具列表可以正常加载。
2. **对话规划**：描述出行需求，由 AI 判断何时调用哪个工具，并根据返回结果给出规划。
3. **生成页面**：让 AI 把规划整理成一个网页。

## 理解 MCP

- **MCP 服务**对外提供一组「工具」，每个工具有名称、说明和参数格式。
- **AI 应用**（这里是 Claude Code）读取工具列表，在需要时发起调用，把结果作为上下文继续推理。
- 好处是同一个 MCP 服务可以被不同的 AI 应用复用，接入方式是统一的。
