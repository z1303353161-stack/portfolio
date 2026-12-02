import { useSearchParams } from 'react-router'
import { ProjectCard } from '@/components/cards/ProjectCard'
import { buttonClass } from '@/components/ui/button'
import { Container } from '@/components/ui/Container'
import { EmptyState } from '@/components/ui/EmptyState'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { FilterChips } from '@/components/ui/Tag'
import { useSiteData } from '@/context/site-data'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { tagStats } from '@/lib/collections'

export default function ProjectsPage() {
  useDocumentTitle('项目')
  const { projects } = useSiteData()
  const [params, setParams] = useSearchParams()
  const tag = params.get('tag') ?? ''
  const filtered = tag ? projects.filter((p) => p.tags.includes(tag)) : projects
  const options = [
    { value: '', label: '全部', count: projects.length },
    ...tagStats(projects).map(({ tag: value, count }) => ({ value, label: value, count })),
  ]

  return (
    <Container className="pb-8 pt-10 sm:pt-14">
      <SectionHeading
        as="h1"
        title="项目"
        description="AI 编程实训中完成的项目。点击卡片查看详细介绍，也可以按技术标签筛选。"
      />
      <div className="mt-8">
        <FilterChips
          label="按技术标签筛选"
          options={options}
          value={tag}
          onChange={(value) => setParams(value ? { tag: value } : {}, { replace: true })}
        />
      </div>
      <p role="status" className="mt-6 text-sm text-haze">
        {tag ? `「${tag}」相关的项目共 ${filtered.length} 个` : `共 ${projects.length} 个项目`}
      </p>
      {filtered.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} headingLevel="h2" />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-4"
          title="没有符合条件的项目"
          description="这个标签下暂时没有项目，可以查看全部项目。"
          action={
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className={buttonClass({ variant: 'secondary' })}
            >
              查看全部项目
            </button>
          }
        />
      )}
    </Container>
  )
}
