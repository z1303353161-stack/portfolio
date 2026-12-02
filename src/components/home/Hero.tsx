import { Link } from 'react-router'
import { FileText, FolderOpen, Mail } from 'lucide-react'
import { Waves } from '@/components/effects/Waves'
import { Avatar } from '@/components/ui/Avatar'
import { buttonClass } from '@/components/ui/button'
import { Container } from '@/components/ui/Container'
import { useSiteData } from '@/context/site-data'

/** 首屏：舷窗头像 + 姓名 + 身份 + 一句话介绍 + 三个行动按钮，底部是柔和的波浪 */
export function Hero() {
  const { profile } = useSiteData()
  return (
    <section id="hero" aria-labelledby="hero-title" className="relative overflow-hidden">
      {/* 水面透下来的光 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(125,211,252,0.13),transparent)]"
      />
      <Container className="relative grid grid-cols-1 items-center gap-10 pb-32 pt-10 sm:pt-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.3fr_1fr] lg:gap-16 lg:pb-40 lg:pt-12">
        <div className="order-2 lg:order-1">
          <h1
            id="hero-title"
            className="text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            {profile.name}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-foam sm:text-xl sm:leading-9">
            {profile.title}
          </p>
          <p className="mt-3 max-w-xl text-base leading-7 text-mist sm:text-lg">
            {profile.tagline}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/projects" className={buttonClass({ size: 'lg' })}>
              <FolderOpen className="size-5" aria-hidden="true" />
              看项目
            </Link>
            <Link to="/resume" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
              <FileText className="size-5" aria-hidden="true" />
              查看简历
            </Link>
            <Link
              to={{ pathname: '/', hash: '#contact' }}
              className={buttonClass({ variant: 'ghost', size: 'lg' })}
            >
              <Mail className="size-5" aria-hidden="true" />
              联系我
            </Link>
          </div>
        </div>
        <div className="order-1 flex justify-start lg:order-2 lg:justify-center">
          <div className="relative size-36 sm:size-48 lg:size-72">
            {/* 声呐波纹：首屏唯一的持续动效，减少动态效果时隐藏 */}
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-accent/45 animate-sonar motion-reduce:hidden"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-accent/30 animate-sonar [animation-delay:2.4s] motion-reduce:hidden"
            />
            <Avatar
              text={profile.avatarText}
              title={`${profile.name}的头像`}
              className="relative size-full drop-shadow-[0_18px_48px_rgba(45,212,191,0.18)]"
            />
          </div>
        </div>
      </Container>
      <Waves className="absolute inset-x-0 bottom-0 h-20 sm:h-28" />
    </section>
  )
}
