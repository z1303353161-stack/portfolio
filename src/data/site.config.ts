/**
 * ★ 站点集中配置 —— 部署前主要改这里 ★
 *
 * - email、githubUsername 为空字符串时，前台不显示对应的链接 / 按钮。
 *   例：email: 'you@example.com'，githubUsername: 'your-github-id'
 * - 这些值是「默认数据」：访客第一次打开网站时写入浏览器 localStorage。
 *   修改后重新部署，没有在后台改过设置的浏览器会自动拿到新值；
 *   在后台「站点设置」里改过的浏览器以后台为准，可用「恢复默认数据」重新同步。
 */
import type { SocialLink } from '@/types'

export const siteConfig = {
  /** 站点标题（浏览器标签页、导航栏、页脚） */
  siteTitle: '赵颖涵的作品集',
  /** 站点描述 */
  siteDescription: '大连海事大学计算机科学与技术专业本科生，记录 AI 编程实训中的项目与技术笔记。',
  /** 联系邮箱，留空则不显示 */
  email: '',
  /** GitHub 用户名（不是完整链接），留空则不显示 */
  githubUsername: 'z1303353161-stack',
  /** 强调色 */
  accentColor: '#2DD4BF',
  /** 其他社交链接，例如 { id: 'link-juejin', label: '掘金', url: 'https://juejin.cn/user/xxx' } */
  socialLinks: [] as SocialLink[],
}

/**
 * 后台默认账号：admin / Ocean@2026（登录后可在「站点设置 → 修改密码」中修改）。
 * 仓库里只保存「盐」和 SHA-256(盐 + ':' + 密码) 的结果，不保存明文密码。
 * 如需更换默认密码，可在 Node 中执行：
 *   node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');console.log(s, c.createHash('sha256').update(s+':'+'新密码').digest('hex'))"
 */
export const defaultAdmin = {
  username: 'admin',
  salt: '5ed78e9385bcb33cfa507a4c26ff2a64',
  passwordHash: '5b3da28c6ac836b122998b8850664a716a7bdb0a6166ebb2da5b6666d471de12',
}
