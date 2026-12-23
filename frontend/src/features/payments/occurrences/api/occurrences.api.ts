import { operationPath, serverClient } from '../../../../shared/api'
import type {
  CorrectPaymentOccurrenceRequest,
  CreatePaymentOccurrenceRequest,
  CreatePaymentServiceOccurrenceRequest,
  PaymentOccurrenceResponse,
  SettlePaymentOccurrenceRequest,
} from '../../../../shared/api/generated/types'
import { toOccurrence } from '../state'
import type { PaymentOccurrence, SettleTarget } from '../state'

/** The settle body; its `status` is a payment state, which the generated type cannot say. */
export type SettleRequest = Omit<SettlePaymentOccurrenceRequest, 'status'> & {
  readonly status: SettleTarget
}

export interface SettleInput {
  readonly id: string
  readonly request: SettleRequest
}

export interface CorrectInput {
  readonly id: string
  readonly request: CorrectPaymentOccurrenceRequest
}

export interface AdditionalInput {
  readonly serviceId: string
  readonly request: CreatePaymentServiceOccurrenceRequest
}

export async function getOccurrence(id: string): Promise<PaymentOccurrence> {
  const response = await serverClient.get<PaymentOccurrenceResponse>(
    operationPath('getPaymentOccurrence', { id }),
  )
  return toOccurrence(response.data)
}

export async function createOneOff(
  request: CreatePaymentOccurrenceRequest,
): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('createPaymentOccurrence', {}),
    request,
  )
  return toOccurrence(response.data)
}

export async function createAdditional(input: AdditionalInput): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('createPaymentServiceOccurrence', { id: input.serviceId }),
    input.request,
  )
  return toOccurrence(response.data)
}

export async function settleOccurrence(input: SettleInput): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('settlePaymentOccurrence', { id: input.id }),
    input.request,
  )
  return toOccurrence(response.data)
}

export async function reopenOccurrence(id: string): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('reopenPaymentOccurrence', { id }),
  )
  return toOccurrence(response.data)
}

export async function correctOccurrence(input: CorrectInput): Promise<PaymentOccurrence> {
  const response = await serverClient.put<PaymentOccurrenceResponse>(
    operationPath('correctPaymentOccurrence', { id: input.id }),
    input.request,
  )
  return toOccurrence(response.data)
}

export async function deleteOccurrence(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deletePaymentOccurrence', { id }))
}
