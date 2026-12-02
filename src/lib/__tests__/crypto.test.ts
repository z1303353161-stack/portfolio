import { describe, expect, it } from 'vitest'
import { defaultAdmin } from '@/data/site.config'
import { createId, hashString, randomHex, sha256Hex, sha256HexSync } from '../crypto'

describe('SHA-256', () => {
  // 标准测试向量（FIPS 180-2）与 Node.js crypto 的计算结果
  const vectors: Array<[string, string]> = [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    ['赵颖涵 · 深海', '1b4e7310bdb593b62f2057226a7e6d301f8b46992d23052997e1f16a6d3848c3'],
    ['a'.repeat(1000), '41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3'],
  ]

  it.each(vectors)('纯 JS 实现：%#', (input, expected) => {
    expect(sha256HexSync(input)).toBe(expected)
  })

  it.each(vectors)('异步版本与纯 JS 实现结果一致：%#', async (input, expected) => {
    expect(await sha256Hex(input)).toBe(expected)
  })

  it('跨越 64 字节分组边界的长度都正确（55 / 56 / 64 字节）', async () => {
    for (const length of [55, 56, 63, 64, 65]) {
      const input = 'x'.repeat(length)
      expect(sha256HexSync(input)).toBe(await sha256Hex(input))
    }
  })

  it('仓库中的默认账号哈希对应 Ocean@2026，且没有保存明文', () => {
    expect(sha256HexSync(`${defaultAdmin.salt}:Ocean@2026`)).toBe(defaultAdmin.passwordHash)
    expect(JSON.stringify(defaultAdmin)).not.toContain('Ocean@2026')
  })
})

describe('随机数与 id', () => {
  it('randomHex 返回指定字节数的十六进制字符串', () => {
    expect(randomHex(16)).toMatch(/^[0-9a-f]{32}$/)
    expect(randomHex(32)).toHaveLength(64)
    expect(randomHex()).not.toBe(randomHex())
  })

  it('createId 带前缀且不重复', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createId('post')))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(id).toMatch(/^post-[0-9a-z]+$/)
  })

  it('hashString 稳定且对内容敏感', () => {
    expect(hashString('hello')).toBe(hashString('hello'))
    expect(hashString('hello')).not.toBe(hashString('hello!'))
  })
})
