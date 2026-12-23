import { setPrivateAccess } from '../../shared/api'
import { openText, sealText } from './crypto'
import type { PlainText } from './crypto'

// The unlocked private session of this tab. It lives in memory only: a reload or
// a new tab starts locked, and nothing is written to the browser storage.

const MILLISECONDS_PER_MINUTE = 60_000

export interface VaultSession {
  readonly key: CryptoKey
  readonly personId: string
  readonly minutes: number
  readonly expiresAt: number
}

type Listener = () => void

let session: VaultSession | null = null
let holds = 0
let locks = 0
const listeners = new Set<Listener>()

function publish(next: VaultSession | null): void {
  session = next
  setPrivateAccess(next !== null)

  for (const listener of listeners) {
    listener()
  }
}

function deadline(minutes: number): number {
  return Date.now() + minutes * MILLISECONDS_PER_MINUTE
}

export function currentSession(): VaultSession | null {
  return session
}

/** How many times the session was locked; a screen keyed by it forgets everything on lock. */
export function lockCount(): number {
  return locks
}

export function subscribeSession(listener: Listener): () => void {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function openSession(key: CryptoKey, personId: string, minutes: number): void {
  publish({ key, personId, minutes, expiresAt: deadline(minutes) })
}

export function extendSession(): void {
  if (session !== null) {
    publish({ ...session, expiresAt: deadline(session.minutes) })
  }
}

export function closeSession(): void {
  if (session !== null) {
    locks += 1
    publish(null)
  }
}

/** An unsaved draft delays the lock at the end of the time; the caller releases it. */
export function holdSession(): () => void {
  holds += 1

  return () => {
    holds -= 1
  }
}

export function isSessionHeld(): boolean {
  return holds > 0
}

function requireSession(): VaultSession {
  if (session === null) {
    throw new Error('The private session is locked')
  }

  return session
}

export function sealWithSession(text: PlainText): Promise<string> {
  const { key, personId } = requireSession()

  return sealText(key, personId, text)
}

export function openWithSession(value: string): Promise<PlainText> {
  const { key, personId } = requireSession()

  return openText(key, personId, value)
}
