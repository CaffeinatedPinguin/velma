import { operationPath, serverClient } from '../../../shared/api'
import type {
  GetNotificationSettingsResponse,
  PushoverSettingsRequest,
  PushoverSettingsResponse,
} from '../../../shared/api/generated/types'

export async function getNotificationSettings(): Promise<GetNotificationSettingsResponse> {
  const response = await serverClient.get<GetNotificationSettingsResponse>(
    operationPath('getNotificationSettings', {}),
  )

  return response.data
}

export async function savePushoverSettings(
  body: PushoverSettingsRequest,
): Promise<PushoverSettingsResponse> {
  const response = await serverClient.put<PushoverSettingsResponse>(
    operationPath('setPushoverSettings', {}),
    body,
  )

  return response.data
}

export async function deletePushoverSettings(): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deletePushoverSettings', {}))
}

export async function testPushover(): Promise<void> {
  await serverClient.post<unknown>(operationPath('testPushover', {}))
}
