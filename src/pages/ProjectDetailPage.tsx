import { Link, useParams } from 'react-router'
import { ArrowLeft, CalendarDays, Check, ExternalLink } from 'lucide-react'
import { ProjectCard } from '@/components/cards/ProjectCard'
import { MarkdownContent } from '@/components/markdown/MarkdownContent'
import { buttonClass } from '@/components/ui/button'
import { Container } from '@/components/ui/Container'
import { CoverArt } from '@/components/ui/CoverArt'
import { GithubIcon } from '@/components/ui/TechIcon'
import { useSiteData } from '@/context/site-data'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatMonth } from '@/lib/format'
import { NotFoundContent } from './NotFoundPage'

export default function ProjectDetailPage() {
  const { slug = '' } = useParams()
  const { projects } = useSiteData()
  const project = projects.find((p) => p.slug === slug)
  useDocumentTitle(project ? project.title : '项目不存在')

  if (!project) {
    return (
      <NotFoundContent
        title="没有找到这个项目"
        description="项目可能已经被删除或改名了，可以回到项目列表看看。"
      />
    )
  }

  const others = projects.filter((p) => p.id !== project.id).slice(0, 3)

  return (
    <article className="pb-8 pt-8 sm:pt-12">
      <Container>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-mist hover:text-accent"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          返回项目列表
        </Link>

        <header className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {project.title}
            </h1>
            <p className="mt-4 text-lg leading-8 text-mist">{project.subtitle}</p>
            <p className="mt-4 flex items-center gap-2 text-sm text-haze">
              <CalendarDays className="size-4" aria-hidden="true" />
              {formatMonth(project.period)}
            </p>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="技术标签">
              {project.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/projects?tag=${encodeURIComponent(tag)}`}
                    className="inline-flex rounded-full border border-white/12 px-3 py-1 text-sm text-mist hover:border-accent/60 hover:text-foam"
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
            {(project.repoUrl || project.demoUrl) && (
              <div className="mt-7 flex flex-wrap gap-3">
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass()}
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    在线演示
                  </a>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass({ variant: 'secondary' })}
                  >
                    <GithubIcon className="size-4" />
                    源代码
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-black/30">
            <CoverArt cover={project.cover} title={project.title} />
          </div>
        </header>

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
          <div className="min-w-0">
            <p className="max-w-3xl text-lg leading-8 text-foam/90">{project.summary}</p>
            {project.content && (
              <MarkdownContent content={project.content} className="mt-6 max-w-3xl" />
            )}
          </div>
          {project.highlights.length > 0 && (
            <aside aria-labelledby="highlights-title">
              <div className="rounded-2xl border border-white/10 bg-abyss-900/50 p-6 lg:sticky lg:top-24">
                <h2 id="highlights-title" className="text-base font-semibold text-white">
                  主要功能
                </h2>
                <ul className="mt-4 space-y-3">
                  {project.highlights.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6 text-foam/90">
                      <Check className="mt-1 size-4 shrink-0 text-accent" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>

        {others.length > 0 && (
          <section aria-labelledby="others-title" className="mt-20 border-t border-white/10 pt-12">
            <h2 id="others-title" className="text-2xl font-bold text-white">
              其他项目
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((item) => (
                <ProjectCard key={item.id} project={item} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </article>
  )
}
