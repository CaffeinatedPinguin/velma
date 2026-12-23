import { operationPath, serverClient } from '../../../shared/api'
import type { ListMySessionsResponse } from '../../../shared/api/generated/types'

export async function listMySessions(): Promise<ListMySessionsResponse> {
  const response = await serverClient.get<ListMySessionsResponse>(
    operationPath('listMySessions', {}),
  )

  return response.data
}

export async function revokeMySession(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('revokeMySession', { id }))
}

export async function revokeMyOtherSessions(): Promise<void> {
  await serverClient.delete<unknown>(operationPath('revokeMyOtherSessions', {}))
}
