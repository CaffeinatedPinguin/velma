// The cryptography of the private session, on the Web Crypto API only. A random
// data key encrypts the texts; a key derived from the password wraps the data
// key, so a password change rewraps one value and rewrites no record.

const KDF_ITERATIONS = 600_000
const KDF_MAX_ITERATIONS = 5_000_000
const SALT_BYTES = 16
const IV_BYTES = 12
const KEY_BITS = 256
const FORMAT = 'v1.'

export interface StoredKey {
  readonly iterations: number
  readonly salt: string
  readonly wrappedKey: string
}

export interface PlainText {
  readonly title: string | null
  readonly content: string
}

const Purpose = { KEY: 'key', NOTE: 'note' } as const

type Purpose = (typeof Purpose)[keyof typeof Purpose]

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function isCryptoAvailable(): boolean {
  // Only a secure context (HTTPS or localhost) has `subtle`.
  return typeof crypto !== 'undefined' && (crypto.subtle as SubtleCrypto | undefined) !== undefined
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''

  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary)
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (character) => character.charCodeAt(0))
}

/** Binds a value to its format, its purpose and its owner. */
function algorithm(iv: Uint8Array<ArrayBuffer>, purpose: Purpose, personId: string): AesGcmParams {
  return { name: 'AES-GCM', iv, additionalData: encoder.encode(`velma:v1:${purpose}:${personId}`) }
}

function pack(iv: Uint8Array, sealed: ArrayBuffer): string {
  const bytes = new Uint8Array(iv.length + sealed.byteLength)

  bytes.set(iv)
  bytes.set(new Uint8Array(sealed), iv.length)

  return FORMAT + toBase64(bytes)
}

interface Packed {
  readonly iv: Uint8Array<ArrayBuffer>
  readonly sealed: Uint8Array<ArrayBuffer>
}

function unpack(value: string): Packed {
  if (!value.startsWith(FORMAT)) {
    throw new Error('Unknown format of an encrypted value')
  }

  const bytes = fromBase64(value.slice(FORMAT.length))

  return { iv: bytes.slice(0, IV_BYTES), sealed: bytes.slice(IV_BYTES) }
}

async function passwordKey(password: string, salt: string, iterations: number): Promise<CryptoKey> {
  if (iterations < KDF_ITERATIONS || iterations > KDF_MAX_ITERATIONS) {
    throw new Error('The key derivation parameters are out of range')
  }

  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations },
    material,
    { name: 'AES-GCM', length: KEY_BITS },
    false,
    ['wrapKey', 'unwrapKey'],
  )
}

async function unwrap(
  stored: StoredKey,
  password: string,
  personId: string,
  extractable: boolean,
): Promise<CryptoKey> {
  const wrapping = await passwordKey(password, stored.salt, stored.iterations)
  const { iv, sealed } = unpack(stored.wrappedKey)

  // A wrong password fails the authentication tag here.
  return crypto.subtle.unwrapKey(
    'raw',
    sealed,
    wrapping,
    algorithm(iv, Purpose.KEY, personId),
    { name: 'AES-GCM', length: KEY_BITS },
    extractable,
    ['encrypt', 'decrypt'],
  )
}

async function wrap(key: CryptoKey, password: string, personId: string): Promise<StoredKey> {
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(SALT_BYTES)))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const wrapping = await passwordKey(password, salt, KDF_ITERATIONS)
  const sealed = await crypto.subtle.wrapKey(
    'raw',
    key,
    wrapping,
    algorithm(iv, Purpose.KEY, personId),
  )

  return { iterations: KDF_ITERATIONS, salt, wrappedKey: pack(iv, sealed) }
}

/** The working key is never extractable; it lives only in the memory of the tab. */
export function openKey(stored: StoredKey, password: string, personId: string): Promise<CryptoKey> {
  return unwrap(stored, password, personId, false)
}

export async function createKey(password: string, personId: string): Promise<StoredKey> {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: KEY_BITS }, true, [
    'encrypt',
    'decrypt',
  ])

  return wrap(key, password, personId)
}

export async function changePassword(
  stored: StoredKey,
  passwords: { readonly current: string; readonly next: string },
  personId: string,
): Promise<StoredKey> {
  const key = await unwrap(stored, passwords.current, personId, true)

  return wrap(key, passwords.next, personId)
}

export async function sealText(key: CryptoKey, personId: string, text: PlainText): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const bytes = encoder.encode(JSON.stringify({ title: text.title, content: text.content }))
  const sealed = await crypto.subtle.encrypt(algorithm(iv, Purpose.NOTE, personId), key, bytes)

  return pack(iv, sealed)
}

export async function openText(
  key: CryptoKey,
  personId: string,
  value: string,
): Promise<PlainText> {
  const { iv, sealed } = unpack(value)
  const bytes = await crypto.subtle.decrypt(algorithm(iv, Purpose.NOTE, personId), key, sealed)

  return JSON.parse(decoder.decode(bytes)) as PlainText
}
