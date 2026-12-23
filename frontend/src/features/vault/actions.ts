import { createVault, getVault, recordVaultEvent, VaultEventKind } from './api/vault.api'
import { createKey, openKey } from './crypto'
import { closeSession, currentSession, openSession } from './session'

export interface UnlockRequest {
  readonly password: string
  readonly personId: string
  readonly minutes: number
}

/**
 * The key is read anew: a cached one may have been replaced on another device.
 * The encrypted records appear only after the server has recorded the unlock.
 */
export async function unlock(request: UnlockRequest): Promise<void> {
  const stored = await getVault()

  if (stored === null) {
    throw new Error('No password is set')
  }

  const key = await openKey(stored, request.password, request.personId)

  await recordVaultEvent(VaultEventKind.UNLOCKED)
  openSession(key, request.personId, request.minutes)
}

export async function setPasswordAndUnlock(request: UnlockRequest): Promise<void> {
  const stored = await createKey(request.password, request.personId)

  await createVault(stored)
  await unlock(request)
}

/** The lock takes effect at once, whether or not the report reaches the server. */
export function lock(event: VaultEventKind): void {
  if (currentSession() === null) {
    return
  }

  closeSession()
  void recordVaultEvent(event).catch(() => undefined)
}
