import { useEffect, useSyncExternalStore } from 'react'
import { currentSession, holdSession, subscribeSession } from './session'
import type { VaultSession } from './session'

export function useVaultSession(): VaultSession | null {
  return useSyncExternalStore(subscribeSession, currentSession)
}

/** Keeps the session open past its end while the caller has an unsaved draft. */
export function useVaultHold(dirty: boolean): void {
  useEffect(() => (dirty ? holdSession() : undefined), [dirty])
}
