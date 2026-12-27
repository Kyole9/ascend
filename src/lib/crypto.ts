/** AES-256-GCM with a PBKDF2 key. The passcode and key live only in memory. */
export interface Sealed { sealed: 1; salt: string; iv: string; data: string }
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) }
const raw = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
export const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)))
export async function deriveKey(code: string, salt: string) {
  const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations: 600_000 }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export async function encrypt(k: CryptoKey, salt: string, text: string): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text))
  return { sealed: 1, salt, iv: b64(iv), data: b64(new Uint8Array(d)) }
}
export async function decrypt(k: CryptoKey, s: Sealed) {
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(s.iv) }, k, raw(s.data)))
}
