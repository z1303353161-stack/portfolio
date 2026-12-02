import { Link } from 'react-router'
import { Mail } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { GithubIcon } from '@/components/ui/TechIcon'
import { useSiteData } from '@/context/site-data'
import { NAV_ITEMS } from './nav-items'

const YEAR = new Date().getFullYear()

export function Footer() {
  const { profile, settings } = useSiteData()
  const hasContact = Boolean(
    settings.email || settings.githubUsername || settings.socialLinks.length,
  )

  return (
    <footer className="mt-12 border-t border-white/10 bg-abyss-950/30 print:hidden">
      <Container className="grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="text-lg font-semibold text-white">{profile.name}</p>
          <p className="mt-2 max-w-sm text-sm leading-6 text-mist">{settings.siteDescription}</p>
        </div>

        <nav aria-labelledby="footer-nav-title">
          <h2 id="footer-nav-title" className="text-sm font-semibold text-foam">
            站内导航
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className="text-mist hover:text-accent">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold text-foam">联系方式</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {settings.email && (
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-2 text-mist hover:text-accent"
                >
                  <Mail className="size-4" aria-hidden="true" />
                  {settings.email}
                </a>
              </li>
            )}
            {settings.githubUsername && (
              <li>
                <a
                  href={`https://github.com/${settings.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-mist hover:text-accent"
                >
                  <GithubIcon className="size-4" />
                  GitHub
                </a>
              </li>
            )}
            {settings.socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-mist hover:text-accent"
                >
                  {link.label}
                </a>
              </li>
            ))}
            {!hasContact && (
              <li className="text-mist">
                可以通过
                <Link
                  to="/#contact"
                  className="mx-1 text-accent underline-offset-4 hover:underline"
                >
                  留言表单
                </Link>
                联系我
              </li>
            )}
          </ul>
        </div>
      </Container>
      <Container>
        <div className="flex flex-col gap-2 border-t border-white/5 py-6 text-xs text-haze sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {YEAR} {profile.name}
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>使用 React、TypeScript 与 Vite 构建</span>
            <Link to="/admin" className="hover:text-foam">
              后台管理
            </Link>
          </p>
        </div>
      </Container>
    </footer>
  )
}
