/**
 * 读取仓库内置的 Markdown 内容（src/content/），转换成 Project / Post。
 * 用 import.meta.glob 在构建时收集文件：新增一个 .md 文件、重新构建后就会自动出现在列表里。
 */
import {
  fmArray,
  fmBoolean,
  fmNumber,
  fmString,
  parseFrontmatter,
  type FrontmatterValue,
} from '@/lib/markdown/frontmatter'
import { describeFirstIssue, postSchema, projectSchema } from '@/lib/schemas'
import {
  COVER_MOTIFS,
  COVER_PALETTES,
  type Cover,
  type CoverMotif,
  type CoverPalette,
  type Post,
  type Project,
} from '@/types'

const postFiles = import.meta.glob<string>('../content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const projectFiles = import.meta.glob<string>('../content/projects/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function fileSlug(path: string): string {
  return (path.split('/').pop() ?? path).replace(/\.md$/, '')
}

/** 内容文件中的日期按北京时间上午 9 点换算成固定的 ISO 时间，保证默认内容的哈希稳定 */
function toIso(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return ''
  return new Date(`${date}T09:00:00+08:00`).toISOString()
}

function readCover(data: Record<string, FrontmatterValue>, fallback: Cover): Cover {
  const motif = fmString(data, 'coverMotif')
  const palette = fmString(data, 'coverPalette')
  return {
    motif: (COVER_MOTIFS as readonly string[]).includes(motif)
      ? (motif as CoverMotif)
      : fallback.motif,
    palette: (COVER_PALETTES as readonly string[]).includes(palette)
      ? (palette as CoverPalette)
      : fallback.palette,
  }
}

export function parsePostFile(path: string, raw: string): Post | null {
  const { data, content } = parseFrontmatter(raw)
  const slug = fmString(data, 'slug', fileSlug(path))
  const date = fmString(data, 'date')
  const parsed = postSchema.safeParse({
    id: `post-${slug}`,
    slug,
    title: fmString(data, 'title'),
    summary: fmString(data, 'summary'),
    tags: fmArray(data, 'tags'),
    cover: readCover(data, { motif: 'waves', palette: 'lagoon' }),
    date,
    published: fmBoolean(data, 'published', true),
    content: content.trim(),
    createdAt: toIso(date),
    updatedAt: toIso(fmString(data, 'updated', date)),
  })
  if (!parsed.success) {
    console.error(`[content] ${path} 格式不正确：${describeFirstIssue(parsed.error)}`)
    return null
  }
  return parsed.data
}

export function parseProjectFile(path: string, raw: string): Project | null {
  const { data, content } = parseFrontmatter(raw)
  const slug = fmString(data, 'slug', fileSlug(path))
  const period = fmString(data, 'period')
  const parsed = projectSchema.safeParse({
    id: `project-${slug}`,
    slug,
    title: fmString(data, 'title'),
    subtitle: fmString(data, 'subtitle'),
    summary: fmString(data, 'summary'),
    highlights: fmArray(data, 'highlights'),
    tags: fmArray(data, 'tags'),
    period,
    repoUrl: fmString(data, 'repoUrl'),
    demoUrl: fmString(data, 'demoUrl'),
    cover: readCover(data, { motif: 'code', palette: 'abyss' }),
    featured: fmBoolean(data, 'featured', false),
    order: fmNumber(data, 'order', 99),
    content: content.trim(),
    createdAt: toIso(`${period}-01`),
    updatedAt: toIso(`${period}-01`),
  })
  if (!parsed.success) {
    console.error(`[content] ${path} 格式不正确：${describeFirstIssue(parsed.error)}`)
    return null
  }
  return parsed.data
}

function collect<T>(
  files: Record<string, string>,
  parse: (path: string, raw: string) => T | null,
): T[] {
  return Object.keys(files)
    .sort()
    .map((path) => parse(path, files[path]))
    .filter((item): item is T => item !== null)
}

export const contentPosts: Post[] = collect(postFiles, parsePostFile)
export const contentProjects: Project[] = collect(projectFiles, parseProjectFile)
