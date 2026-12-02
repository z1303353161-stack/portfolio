import { useId } from 'react'
import { CoverArt } from '@/components/ui/CoverArt'
import { COVER_MOTIF_LABELS, COVER_PALETTES_MAP } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { COVER_MOTIFS, COVER_PALETTES, type Cover } from '@/types'

/** 封面选择：图案 + 配色，右侧实时预览（全部由代码生成，不需要上传图片） */
export function CoverPicker({
  value,
  onChange,
  title,
}: {
  value: Cover
  onChange: (cover: Cover) => void
  title: string
}) {
  const name = useId()
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_14rem]">
      <div className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foam">图案</legend>
          <div className="flex flex-wrap gap-2">
            {COVER_MOTIFS.map((motif) => (
              <label key={motif} className="cursor-pointer">
                <input
                  type="radio"
                  name={`${name}-motif`}
                  value={motif}
                  checked={value.motif === motif}
                  onChange={() => onChange({ ...value, motif })}
                  className="peer sr-only"
                />
                <span className="inline-flex h-8 items-center rounded-lg border border-white/15 px-3 text-sm text-mist transition-colors peer-checked:border-accent peer-checked:bg-accent/15 peer-checked:text-foam peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                  {COVER_MOTIF_LABELS[motif]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foam">配色</legend>
          <div className="flex flex-wrap gap-2">
            {COVER_PALETTES.map((palette) => {
              const colors = COVER_PALETTES_MAP[palette]
              return (
                <label key={palette} className="cursor-pointer">
                  <input
                    type="radio"
                    name={`${name}-palette`}
                    value={palette}
                    checked={value.palette === palette}
                    onChange={() => onChange({ ...value, palette })}
                    className="peer sr-only"
                  />
                  <span className="inline-flex h-8 items-center gap-2 rounded-lg border border-white/15 pl-1.5 pr-3 text-sm text-mist transition-colors peer-checked:border-accent peer-checked:text-foam peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                    <span
                      aria-hidden="true"
                      className="size-5 rounded-md"
                      style={{
                        background: `linear-gradient(135deg, ${colors.from}, ${colors.to})`,
                      }}
                    />
                    {colors.label}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-foam">预览</p>
        <div className={cn('aspect-[16/9] overflow-hidden rounded-lg border border-white/10')}>
          <CoverArt cover={value} title={title || '未命名'} />
        </div>
      </div>
    </div>
  )
}
