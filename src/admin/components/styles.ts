import { buttonClass, type ButtonSize, type ButtonVariant } from '@/components/ui/button'

/** 后台按钮：圆角矩形，比前台的胶囊按钮更克制 */
export function adminButton(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
) {
  return buttonClass({ variant, size, shape: 'rounded', className })
}

/** 列表行里的小图标按钮 */
export const iconButtonClass =
  'inline-flex size-8 items-center justify-center rounded-lg text-mist transition-colors hover:bg-white/[0.07] hover:text-foam disabled:pointer-events-none disabled:opacity-35'
