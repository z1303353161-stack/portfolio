/** 前台导航项：首页上的区块用锚点，其余是独立页面 */
export interface NavItem {
  label: string
  to: string
  /** 首页上对应的区块 id（用于滚动高亮） */
  section?: string
  /** 独立页面的路径前缀（用于高亮） */
  match?: string
}

export const NAV_ITEMS: NavItem[] = [
  { label: '首页', to: '/', section: 'hero' },
  { label: '关于', to: '/#about', section: 'about' },
  { label: '技能', to: '/#skills', section: 'skills' },
  { label: '项目', to: '/projects', section: 'projects', match: '/projects' },
  { label: '博客', to: '/blog', section: 'blog', match: '/blog' },
  { label: '联系', to: '/#contact', section: 'contact' },
  { label: '简历', to: '/resume', match: '/resume' },
]

export const HOME_SECTIONS = NAV_ITEMS.flatMap((item) => (item.section ? [item.section] : []))
