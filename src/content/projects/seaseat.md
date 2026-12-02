---
title: 海座 SeaSeat
subtitle: 自习室座位预约系统（Vue 3 + Flask 全栈）
summary: 面向学生和管理员的自习室座位预约系统。前端使用 Vue 3，后端使用 Flask，数据库支持 SQLite / MySQL。学生在座位图上选座预约并签到，系统用信用分记录履约情况，管理员通过数据看板了解使用情况。
period: 2026-10
tags: [Vue 3, Flask, Python, SQLite, MySQL, 全栈]
highlights:
  - 学生 / 管理员双角色，登录后进入各自的界面
  - 座位图选座，直观展示座位状态
  - 预约后签到，信用分记录履约情况
  - 管理员数据看板，查看预约与使用情况
repoUrl: ""
demoUrl: ""
coverMotif: seats
coverPalette: glacier
featured: true
order: 3
---

## 做了什么

海座 SeaSeat 是一个自习室座位预约系统，也是这次实训里唯一一个前后端分离的全栈项目：前端 Vue 3，后端 Flask，数据库支持 SQLite 和 MySQL。

## 实现思路

- **前后端分离**：Vue 3 负责页面和交互，通过 JSON 接口与 Flask 后端通信。
- **双角色**：登录后按角色进入不同页面；权限需要在后端接口中校验，前端隐藏按钮只是界面上的区分。
- **座位图**：座位按行列组织，前端渲染成网格，用颜色区分不同状态。
- **数据库**：SQLite 是单个文件，不用单独安装数据库服务，适合本地运行；MySQL 适合需要多人同时访问的部署环境。

## 涉及的知识点

| 层 | 技术 |
|---|---|
| 前端 | Vue 3、组件化、路由 |
| 后端 | Flask、REST 接口、权限校验 |
| 数据 | SQLite / MySQL、表结构设计 |
