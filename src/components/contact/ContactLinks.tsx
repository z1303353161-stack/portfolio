import { ExternalLink, Mail } from 'lucide-react'
import { GithubIcon } from '@/components/ui/TechIcon'
import { useSiteData } from '@/context/site-data'
import { cn } from '@/lib/utils'
import { CopyButton } from './CopyButton'

/** 联系方式：邮箱（可复制）+ GitHub + 其他社交链接；都没配置时给出替代方式 */
export function ContactLinks({ className }: { className?: string }) {
  const { settings } = useSiteData()
  const { email, githubUsername, socialLinks } = settings
  const nothing = !email && !githubUsername && socialLinks.length === 0

  return (
    <div className={cn('space-y-4', className)}>
      {email && (
        <div className="rounded-xl border border-white/10 bg-abyss-900/40 p-5">
          <p className="flex items-center gap-2 text-sm text-mist">
            <Mail className="size-4" aria-hidden="true" />
            邮箱
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${email}`}
              className="break-all text-lg font-medium text-foam hover:text-accent"
            >
              {email}
            </a>
            <CopyButton text={email} label="复制邮箱" />
          </div>
        </div>
      )}

      {(githubUsername || socialLinks.length > 0) && (
        <ul className="flex flex-wrap gap-3">
          {githubUsername && (
            <li>
              <a
                href={`https://github.com/${githubUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-sm text-foam hover:border-accent/60"
              >
                <GithubIcon className="size-4" />
                GitHub
                <span className="text-haze">@{githubUsername}</span>
              </a>
            </li>
          )}
          {socialLinks.map((link) => (
            <li key={link.id}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-sm text-foam hover:border-accent/60"
              >
                {link.label}
                <ExternalLink className="size-3.5 text-haze" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}

      {nothing && (
        <p className="rounded-xl border border-dashed border-white/15 p-5 text-sm leading-6 text-mist">
          邮箱和社交账号还在整理中，现在可以先通过留言表单联系我。
        </p>
      )}
    </div>
  )
}
