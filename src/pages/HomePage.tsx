import { AboutSection } from '@/components/home/AboutSection'
import { FeaturedProjects } from '@/components/home/FeaturedProjects'
import { Hero } from '@/components/home/Hero'
import { SkillsSection } from '@/components/home/SkillsSection'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function HomePage() {
  useDocumentTitle()
  return (
    <>
      <Hero />
      <AboutSection />
      <SkillsSection />
      <FeaturedProjects />
    </>
  )
}
