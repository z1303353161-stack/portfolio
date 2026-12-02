import type { ReactNode } from 'react'
import { Printer } from 'lucide-react'
import { buttonClass } from '@/components/ui/button'
import { Container } from '@/components/ui/Container'
import { useSiteData } from '@/context/site-data'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatDateCompact, formatMonth } from '@/lib/format'
import { SKILL_CATEGORY_LABELS, SKILL_LEVEL_LABELS } from '@/lib/labels'
import { SKILL_CATEGORIES } from '@/types'

function ResumeSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7 break-inside-avoid-page">
      <h3 className="border-b border-slate-300 pb-1.5 text-base font-bold tracking-wide text-slate-900">
        {title}
      </h3>
      <div className="mt-3 text-[14px] leading-7 text-slate-700">{children}</div>
    </section>
  )
}

/**
 * 简历：由个人信息、技能、项目、文章自动排版。
 * 屏幕上是一张白色「纸」，打印时隐藏导航和背景，可在打印对话框中另存为 PDF。
 */
export default function ResumePage() {
  useDocumentTitle('简历')
  const { profile, skills, projects, posts, settings } = useSiteData()
  const siteUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href
  const skillGroups = SKILL_CATEGORIES.map((category) => ({
    category,
    items: skills.filter((s) => s.category === category),
  })).filter((group) => group.items.length > 0)

  return (
    <div className="pb-16 pt-8 sm:pt-12 print:p-0">
      <Container className="max-w-4xl print:max-w-none print:px-0">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">简历</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-mist">
              根据网站上的个人信息自动排版，内容随后台修改同步更新。点击按钮后，在打印对话框中选择「另存为
              PDF」即可保存。
            </p>
          </div>
          <button type="button" onClick={() => window.print()} className={buttonClass()}>
            <Printer className="size-4" aria-hidden="true" />
            打印 / 另存为 PDF
          </button>
        </div>

        <article
          aria-label={`${profile.name}的简历`}
          className="rounded-2xl bg-white px-6 py-9 text-slate-800 shadow-2xl shadow-black/40 sm:px-12 sm:py-12 print:rounded-none print:p-0 print:shadow-none"
        >
          <header className="flex flex-col gap-4 border-b-2 border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-wide text-slate-900">{profile.name}</h2>
              <p className="mt-2 text-[15px] text-slate-700">{profile.title}</p>
            </div>
            <ul className="space-y-0.5 text-[13px] text-slate-700 sm:text-right">
              {settings.email && <li>邮箱：{settings.email}</li>}
              {settings.githubUsername && <li>GitHub：github.com/{settings.githubUsername}</li>}
              <li className="break-all">作品集：{siteUrl}</li>
            </ul>
          </header>

          <ResumeSection title="个人简介">
            <p>{profile.tagline}</p>
            {profile.interests.length > 0 && <p>关注方向：{profile.interests.join('、')}</p>}
          </ResumeSection>

          {profile.education.length > 0 && (
            <ResumeSection title="教育背景">
              <ul className="space-y-1">
                {profile.education.map((edu) => (
                  <li key={edu.id} className="flex flex-wrap justify-between gap-x-6">
                    <span>
                      <strong className="font-semibold text-slate-900">{edu.school}</strong>
                      <span className="ml-3">{edu.major}</span>
                      <span className="ml-3">{edu.degree}</span>
                    </span>
                    <span className="text-slate-600">{edu.period}</span>
                    {edu.description && <span className="w-full">{edu.description}</span>}
                  </li>
                ))}
              </ul>
            </ResumeSection>
          )}

          {skillGroups.length > 0 && (
            <ResumeSection title="专业技能">
              <dl className="space-y-1">
                {skillGroups.map(({ category, items }) => (
                  <div key={category} className="flex gap-3">
                    <dt className="w-24 shrink-0 font-semibold text-slate-900">
                      {SKILL_CATEGORY_LABELS[category]}
                    </dt>
                    <dd>
                      {items.map((s) => `${s.name}（${SKILL_LEVEL_LABELS[s.level]}）`).join('、')}
                    </dd>
                  </div>
                ))}
              </dl>
            </ResumeSection>
          )}

          {projects.length > 0 && (
            <ResumeSection title="项目经历">
              <ul className="space-y-4">
                {projects.map((project) => (
                  <li key={project.id} className="break-inside-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                      <p>
                        <strong className="font-semibold text-slate-900">{project.title}</strong>
                        <span className="ml-2 text-slate-600">{project.subtitle}</span>
                      </p>
                      <span className="text-slate-600">{formatMonth(project.period)}</span>
                    </div>
                    <p className="text-[13px] text-slate-600">技术：{project.tags.join(' / ')}</p>
                    {project.highlights.length > 0 && (
                      <ul className="mt-1 list-disc pl-5">
                        {project.highlights.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </ResumeSection>
          )}

          {posts.length > 0 && (
            <ResumeSection title="技术笔记">
              <ul className="space-y-0.5">
                {posts.map((post) => (
                  <li key={post.id} className="flex flex-wrap justify-between gap-x-6">
                    <span>{post.title}</span>
                    <span className="text-slate-600">{formatDateCompact(post.date)}</span>
                  </li>
                ))}
              </ul>
            </ResumeSection>
          )}
        </article>
      </Container>
    </div>
  )
}
