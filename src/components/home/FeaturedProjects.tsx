import { Link } from 'react-router'
import { ProjectCard } from '@/components/cards/ProjectCard'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useSiteData } from '@/context/site-data'

/** 首页精选项目：最多 3 个，没有标记精选时取前 3 个 */
export function FeaturedProjects() {
  const { projects } = useSiteData()
  const featured = projects.filter((p) => p.featured)
  const shown = (featured.length > 0 ? featured : projects).slice(0, 3)

  return (
    <section id="projects" aria-labelledby="projects-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          id="projects-title"
          title="项目"
          description="AI 编程实训中完成的项目，从浏览器插件、桌面应用到全栈系统。"
          action={
            projects.length > 0 && (
              <Link
                to="/projects"
                className="text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                查看全部 {projects.length} 个项目
              </Link>
            )
          }
        />
        {shown.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <p className="mt-10 text-mist">项目整理中。</p>
        )}
      </Container>
    </section>
  )
}
