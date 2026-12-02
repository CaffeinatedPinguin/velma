import { operationPath, serverClient } from '../../../shared/api'
import type {
  GetLanguageResponse,
  GetTimeZoneResponse,
  SetLanguageRequest,
  SetTimeZoneRequest,
} from '../../../shared/api/generated/types'

export async function getTimeZone(): Promise<GetTimeZoneResponse> {
  const response = await serverClient.get<GetTimeZoneResponse>(operationPath('getTimeZone', {}))
  return response.data
}

export async function setTimeZone(request: SetTimeZoneRequest): Promise<GetTimeZoneResponse> {
  const response = await serverClient.put<GetTimeZoneResponse>(
    operationPath('setTimeZone', {}),
    request,
  )
  return response.data
}

export async function resetTimeZone(): Promise<void> {
  await serverClient.delete<unknown>(operationPath('resetTimeZone', {}))
}

export async function getLanguage(): Promise<GetLanguageResponse> {
  const response = await serverClient.get<GetLanguageResponse>(operationPath('getLanguage', {}))
  return response.data
}

export async function setLanguage(request: SetLanguageRequest): Promise<GetLanguageResponse> {
  const response = await serverClient.put<GetLanguageResponse>(
    operationPath('setLanguage', {}),
    request,
  )
  return response.data
}

export async function resetLanguage(): Promise<void> {
  await serverClient.delete<unknown>(operationPath('resetLanguage', {}))
}
