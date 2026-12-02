import { Container } from '@/components/ui/Container'
import { LevelMeter } from '@/components/ui/LevelMeter'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { TechIcon } from '@/components/ui/TechIcon'
import { useSiteData } from '@/context/site-data'
import { SKILL_CATEGORY_LABELS } from '@/lib/labels'
import { SKILL_CATEGORIES } from '@/types'

/** 技能：按四个分类分组，图标 + 名称 + 用在哪里 + 熟练度 */
export function SkillsSection() {
  const { skills } = useSiteData()
  const groups = SKILL_CATEGORIES.map((category) => ({
    category,
    items: skills.filter((skill) => skill.category === category),
  })).filter((group) => group.items.length > 0)

  return (
    <section id="skills" aria-labelledby="skills-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          id="skills-title"
          title="技能"
          description="只列出在项目里实际用过的技术，熟练度按「了解、入门、熟悉、熟练、精通」五级标注。"
        />
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {groups.map(({ category, items }) => (
            <section
              key={category}
              aria-labelledby={`skills-${category}`}
              className="rounded-2xl border border-white/10 bg-abyss-900/45 p-5 sm:p-6"
            >
              <h3
                id={`skills-${category}`}
                className="flex items-baseline justify-between text-base font-semibold text-white"
              >
                {SKILL_CATEGORY_LABELS[category]}
                <span className="text-xs font-normal text-haze">{items.length} 项</span>
              </h3>
              <ul className="mt-3 divide-y divide-white/[0.06]">
                {items.map((skill) => (
                  <li key={skill.id} className="flex items-center gap-3 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-foam">
                      <TechIcon name={skill.icon} className="size-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foam">{skill.name}</p>
                      {skill.note && (
                        <p className="truncate text-xs leading-5 text-haze">{skill.note}</p>
                      )}
                    </div>
                    <LevelMeter level={skill.level} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Container>
    </section>
  )
}
