import type { Profile } from '@/types'

/**
 * 默认个人信息。只使用已确认的信息：姓名、学校、专业、年级、方向，以及实训项目。
 * 可在后台「个人信息」中修改。
 */
export const defaultProfile: Profile = {
  name: '赵颖涵',
  avatarText: '赵',
  title: '大连海事大学计算机科学与技术（拔尖实验班）2023 级本科生',
  tagline: '正在学习 Web 全栈开发，对 AI 辅助编程感兴趣。',
  bio: [
    '我是赵颖涵，大连海事大学计算机科学与技术（拔尖实验班）2023 级本科生。',
    '目前正在学习 Web 全栈开发，也对 AI 辅助编程很感兴趣。在 2026 年 10 月的 AI 编程实训中，我按照「需求研究 → PRD → 技术设计 → AGENTS.md → 开发 → 部署」的流程，借助 AI 编程工具完成了浏览器插件、桌面阅读器、全栈预约系统等几个小项目。',
    '这个网站用来整理这些项目和过程中的技术笔记，也是一次把前台展示和后台管理做完整的练习。',
  ].join('\n\n'),
  interests: ['Web 全栈开发', 'AI 辅助编程'],
  education: [
    {
      id: 'edu-dlmu',
      school: '大连海事大学',
      major: '计算机科学与技术（拔尖实验班）',
      degree: '本科',
      period: '2023 级 · 在读',
      description: '',
    },
  ],
  timeline: [
    {
      id: 'tl-2023-dlmu',
      date: '2023',
      title: '进入大连海事大学',
      description: '就读计算机科学与技术（拔尖实验班）。',
    },
    {
      id: 'tl-2026-10-picpick',
      date: '2026.10',
      title: '拾图 PicPick',
      description:
        'AI 编程实训：Chrome MV3 电商图片提取下载插件，以及部署在 GitHub Pages 上的静态官网。',
    },
    {
      id: 'tl-2026-10-bookisle',
      date: '2026.10',
      title: '书屿 BookIsle',
      description: '基于 Electron 的本地电子书阅读器，支持 TXT / EPUB。',
    },
    {
      id: 'tl-2026-10-seaseat',
      date: '2026.10',
      title: '海座 SeaSeat',
      description: 'Vue 3 + Flask 的自习室座位预约系统，学生 / 管理员双角色。',
    },
    {
      id: 'tl-2026-10-ai',
      date: '2026.10',
      title: '零代码与 MCP 实践',
      description:
        '用 AI 零代码平台通过对话生成待办应用；在 Claude Code 中接入 MCP 服务生成出行规划页面。',
    },
    {
      id: 'tl-2026-12-portfolio',
      date: '2026.12',
      title: '个人作品集网站',
      description: '也就是本站：React + TypeScript 的前台展示与后台管理。',
    },
  ],
}
