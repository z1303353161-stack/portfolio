import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, type Location } from 'react-router'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { errorMessage } from '@/api'
import { Field } from '@/components/form/Field'
import { inputClass } from '@/components/form/styles'
import { Avatar } from '@/components/ui/Avatar'
import { useSiteData } from '@/context/site-data'
import { useZodForm } from '@/hooks/useZodForm'
import { loginSchema } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { useAuth } from '../auth/auth-context'
import { adminButton } from '../components/styles'
import { useAdminTitle } from '../hooks/useAdminTitle'

export default function LoginPage() {
  useAdminTitle('登录')
  const { profile } = useSiteData()
  const { state, login } = useAuth()
  const location = useLocation()
  const form = useZodForm(loginSchema, { username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // 登录后回到原来想访问的页面
  const from = (location.state as { from?: Location } | null)?.from
  const target =
    from && from.pathname !== '/admin/login'
      ? `${from.pathname}${from.search}${from.hash}`
      : '/admin'

  if (state.status === 'authenticated') return <Navigate to={target} replace />

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const data = form.validate()
    if (!data) return
    setSubmitting(true)
    setError('')
    try {
      await login(data.username, data.password)
    } catch (err) {
      setError(errorMessage(err, '登录失败，请稍后重试'))
      setSubmitting(false)
    }
  }

  return (
    <div
      data-admin-ready
      className="flex min-h-screen items-center justify-center bg-abyss-950 px-4 py-12"
    >
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <Avatar text={profile.avatarText} decorative className="size-14" />
          <h1 className="mt-5 text-2xl font-bold text-white">登录后台</h1>
          <p className="mt-2 text-sm text-mist">管理个人信息、技能、项目、博客和留言</p>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          aria-label="登录表单"
          className="mt-8 space-y-5 rounded-xl border border-white/[0.08] bg-abyss-900 p-6"
        >
          <Field label="账号" error={form.errors.username}>
            {(props) => (
              <input
                {...props}
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={form.values.username}
                onChange={(e) => form.setField('username', e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="密码" error={form.errors.password}>
            {(props) => (
              <div className="relative">
                <input
                  {...props}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.values.password}
                  onChange={(e) => form.setField('password', e.target.value)}
                  className={cn(inputClass, 'pr-11')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-haze hover:text-foam"
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </Field>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-foam"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={adminButton('primary', 'lg', 'w-full')}
          >
            <LockKeyhole className="size-4" aria-hidden="true" />
            {submitting ? '正在登录…' : '登录'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm">
          <Link to="/" className="text-mist hover:text-accent">
            返回{profile.name}的网站
          </Link>
        </p>
      </div>
    </div>
  )
}
