import { Link } from 'react-router'
import { buttonClass } from '@/components/ui/button'
import { Container } from '@/components/ui/Container'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

/** 404 内容：说明发生了什么，并给出可以去的地方 */
export function NotFoundContent({
  title = '这片海域还没有被探索过',
  description = '你访问的页面不存在，可能是链接写错了，或者内容已经被移走。',
}: {
  title?: string
  description?: string
}) {
  return (
    <Container className="flex min-h-[62vh] flex-col justify-center py-20">
      <p className="text-sm font-semibold text-coral">404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-xl leading-7 text-mist">{description}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className={buttonClass()}>
          回到首页
        </Link>
        <Link to="/projects" className={buttonClass({ variant: 'secondary' })}>
          看看项目
        </Link>
        <Link to="/blog" className={buttonClass({ variant: 'ghost' })}>
          读读博客
        </Link>
      </div>
    </Container>
  )
}

export default function NotFoundPage() {
  useDocumentTitle('页面不存在')
  return <NotFoundContent />
}
