import { operationPath, serverClient } from '../../../shared/api'
import type {
  GetLoginOptionsResponse,
  GetMeResponse,
  ChangeMyPasswordRequest,
  LogInLocallyRequest,
} from '../../../shared/api/generated/types'
import { LOGOUT_PATH } from '../paths'

export async function getLoginOptions(): Promise<GetLoginOptionsResponse> {
  const response = await serverClient.get<GetLoginOptionsResponse>(
    operationPath('getLoginOptions', {}),
  )

  return response.data
}

export async function logInLocally(request: LogInLocallyRequest): Promise<void> {
  await serverClient.post<unknown>(operationPath('logInLocally', {}), request)
}

export async function getMe(): Promise<GetMeResponse> {
  const response = await serverClient.get<GetMeResponse>(operationPath('getMe', {}))

  return response.data
}

export async function changeMyPassword(request: ChangeMyPasswordRequest): Promise<void> {
  await serverClient.post<unknown>(operationPath('changeMyPassword', {}), request)
}

// Sign-out is not part of the OpenAPI contract, so it takes its path from the
// single constant. The shared client sends the XSRF header for every request.
export async function logout(): Promise<void> {
  await serverClient.post<unknown>(LOGOUT_PATH)
}
