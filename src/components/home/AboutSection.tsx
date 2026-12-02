import { GraduationCap } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useSiteData } from '@/context/site-data'
import { cn } from '@/lib/utils'

/** 关于：简介、方向、教育背景、学习时间线 */
export function AboutSection() {
  const { profile } = useSiteData()
  const paragraphs = profile.bio.split(/\n\s*\n/).filter((p) => p.trim())
  const lastIndex = profile.timeline.length - 1

  return (
    <section id="about" aria-labelledby="about-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeading id="about-title" title="关于我" />
        <div className="mt-10 grid grid-cols-1 gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
          <div>
            <div className="max-w-2xl space-y-5 text-base leading-8 text-foam/90 sm:text-[17px]">
              {paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {profile.interests.length > 0 && (
              <div className="mt-8">
                <h3 className="text-sm font-medium text-mist">关注方向</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {profile.interests.map((interest) => (
                    <li
                      key={interest}
                      className="rounded-full border border-accent/35 bg-accent/[0.07] px-3.5 py-1 text-sm text-foam"
                    >
                      {interest}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {profile.education.length > 0 && (
              <div className="mt-12">
                <h3 className="text-lg font-semibold text-white">教育背景</h3>
                <ul className="mt-4 space-y-3">
                  {profile.education.map((edu) => (
                    <li
                      key={edu.id}
                      className="flex gap-4 rounded-xl border border-white/10 bg-abyss-900/40 p-5"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-accent">
                        <GraduationCap className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-white">{edu.school}</p>
                        <p className="mt-0.5 text-sm text-foam/90">
                          {edu.major}
                          <span className="ml-2 text-mist">{edu.degree}</span>
                        </p>
                        <p className="mt-1 text-sm text-haze">{edu.period}</p>
                        {edu.description && (
                          <p className="mt-2 text-sm leading-6 text-mist">{edu.description}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {profile.timeline.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-white">学习时间线</h3>
              <ol className="relative mt-6 space-y-7 border-l border-white/12 pl-7">
                {profile.timeline.map((item, i) => (
                  <li key={item.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute -left-[33px] top-1.5 size-2.5 rounded-full ring-4 ring-abyss-850',
                        i === lastIndex ? 'bg-coral' : 'bg-accent',
                      )}
                    />
                    <p className="text-xs font-medium tracking-wide text-haze tabular-nums">
                      {item.date}
                    </p>
                    <p className="mt-1 font-semibold text-white">{item.title}</p>
                    {item.description && (
                      <p className="mt-1 text-sm leading-6 text-mist">{item.description}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </Container>
    </section>
  )
}
