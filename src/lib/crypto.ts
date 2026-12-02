/**
 * 哈希与随机数工具。
 * 登录密码用「盐 + SHA-256」比对：优先使用浏览器内置的 crypto.subtle；
 * 它只在安全上下文（HTTPS / localhost）可用，例如手机通过局域网 IP 访问开发服务器时不可用，
 * 这时退回下面的纯 JS 实现，两者结果完全一致（见测试）。
 */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

/** 纯 JS 的 SHA-256（UTF-8 编码），返回 64 位十六进制字符串 */
export function sha256HexSync(message: string): string {
  const bytes = new TextEncoder().encode(message)
  // 填充：追加 0x80，补 0 到 56 mod 64，最后 8 字节写入大端序的比特长度
  const totalLength = Math.ceil((bytes.length + 9) / 64) * 64
  const buffer = new Uint8Array(totalLength)
  buffer.set(bytes)
  buffer[bytes.length] = 0x80
  const view = new DataView(buffer.buffer)
  const bitLength = bytes.length * 8
  view.setUint32(totalLength - 8, Math.floor(bitLength / 0x100000000))
  view.setUint32(totalLength - 4, bitLength >>> 0)

  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ])
  const w = new Uint32Array(64)

  for (let offset = 0; offset < totalLength; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }

    let [a, b, c, d, e, f, g, h] = hash
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (h + s1 + ch + K[i] + w[i]) >>> 0
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (s0 + maj) >>> 0
      h = g
      g = f
      f = e
      e = (d + t1) >>> 0
      d = c
      c = b
      b = a
      a = (t1 + t2) >>> 0
    }
    hash[0] += a
    hash[1] += b
    hash[2] += c
    hash[3] += d
    hash[4] += e
    hash[5] += f
    hash[6] += g
    hash[7] += h
  }

  let out = ''
  for (const word of hash) out += word.toString(16).padStart(8, '0')
  return out
}

/** SHA-256（UTF-8），优先使用 Web Crypto，不可用时使用纯 JS 实现 */
export async function sha256Hex(message: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle
  if (subtle && globalThis.isSecureContext !== false) {
    try {
      const digest = await subtle.digest('SHA-256', new TextEncoder().encode(message))
      return toHex(new Uint8Array(digest))
    } catch {
      // 某些环境（如 jsdom）的 TypedArray 跨 realm，digest 会抛错，退回纯 JS 实现
    }
  }
  return sha256HexSync(message)
}

/** 生成 bytes 个随机字节的十六进制字符串（getRandomValues 在非安全上下文也可用） */
export function randomHex(bytes = 16): string {
  const array = new Uint8Array(bytes)
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(array)
  } else {
    for (let i = 0; i < bytes; i++) array[i] = Math.floor(Math.random() * 256)
  }
  return toHex(array)
}

/** 生成数据 id，例如 post-m3k2a1b9c0d1 */
export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${randomHex(4)}`
}

/** 计算字符串的 53 位哈希（cyrb53），用于判断默认内容是否变化，不用于安全场景 */
export function hashString(input: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}
