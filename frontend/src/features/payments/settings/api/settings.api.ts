import { operationPath, serverClient } from '../../../../shared/api'
import type {
  PaymentSettingsRequest,
  PaymentSettingsResponse,
} from '../../../../shared/api/generated/types'

export async function getPaymentSettings(): Promise<PaymentSettingsResponse> {
  const response = await serverClient.get<PaymentSettingsResponse>(
    operationPath('getPaymentSettings', {}),
  )

  return response.data
}

export async function updatePaymentSettings(
  request: PaymentSettingsRequest,
): Promise<PaymentSettingsResponse> {
  const response = await serverClient.put<PaymentSettingsResponse>(
    operationPath('updatePaymentSettings', {}),
    request,
  )

  return response.data
}
