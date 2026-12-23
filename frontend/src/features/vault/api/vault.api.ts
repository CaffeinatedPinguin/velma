import { isNotFoundException, operationPath, serverClient } from '../../../shared/api'
import type {
  GetVaultResponse,
  RecordVaultEventRequest,
  ReplaceVaultRequest,
} from '../../../shared/api/generated/types'

export const VaultEventKind = {
  UNLOCKED: 'UNLOCKED',
  LOCKED_BY_USER: 'LOCKED_BY_USER',
  LOCKED_BY_TIMEOUT: 'LOCKED_BY_TIMEOUT',
} as const

export type VaultEventKind = (typeof VaultEventKind)[keyof typeof VaultEventKind]

/** Null when the person has not set a password yet. */
export async function getVault(): Promise<GetVaultResponse | null> {
  try {
    const response = await serverClient.get<GetVaultResponse>(operationPath('getVault', {}))

    return response.data
  } catch (error) {
    if (isNotFoundException(error)) {
      return null
    }

    throw error
  }
}

export async function createVault(request: ReplaceVaultRequest): Promise<void> {
  await serverClient.post<unknown>(operationPath('createVault', {}), request)
}

export async function replaceVault(request: ReplaceVaultRequest): Promise<void> {
  await serverClient.put<unknown>(operationPath('replaceVault', {}), request)
}

export async function deleteVault(): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteVault', {}))
}

export async function recordVaultEvent(event: VaultEventKind): Promise<void> {
  const request: RecordVaultEventRequest = { event }

  await serverClient.post<unknown>(operationPath('recordVaultEvent', {}), request)
}
