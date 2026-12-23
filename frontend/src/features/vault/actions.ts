import { createVault, recordVaultEvent, VaultEventKind } from './api/vault.api'
import { createKey, openKey } from './crypto'
import type { StoredKey } from './crypto'
import { closeSession, currentSession, openSession } from './session'

export interface UnlockRequest {
  readonly password: string
  readonly personId: string
  readonly minutes: number
}

/** The encrypted records appear only after the server has recorded the unlock. */
export async function unlock(stored: StoredKey, request: UnlockRequest): Promise<void> {
  const key = await openKey(stored, request.password, request.personId)

  await recordVaultEvent(VaultEventKind.UNLOCKED)
  openSession(key, request.personId, request.minutes)
}

export async function setPasswordAndUnlock(request: UnlockRequest): Promise<void> {
  const stored = await createKey(request.password, request.personId)

  await createVault(stored)
  await unlock(stored, request)
}

/** The lock takes effect at once, whether or not the report reaches the server. */
export function lock(event: VaultEventKind): void {
  if (currentSession() === null) {
    return
  }

  closeSession()
  void recordVaultEvent(event).catch(() => undefined)
}
