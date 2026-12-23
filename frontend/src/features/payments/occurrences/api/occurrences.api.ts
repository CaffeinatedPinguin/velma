import { operationPath, serverClient } from '../../../../shared/api'
import type {
  CorrectPaymentOccurrenceRequest,
  CreatePaymentOccurrenceRequest,
  CreatePaymentServiceOccurrenceRequest,
  PaymentOccurrenceResponse,
  SettlePaymentOccurrenceRequest,
} from '../../../../shared/api/generated/types'
import type { PaymentOccurrence } from '../state'

export interface SettleInput {
  readonly id: string
  readonly request: SettlePaymentOccurrenceRequest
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

  return response.data
}

export async function createOneOff(
  request: CreatePaymentOccurrenceRequest,
): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('createPaymentOccurrence', {}),
    request,
  )

  return response.data
}

export async function createAdditional(input: AdditionalInput): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('createPaymentServiceOccurrence', { id: input.serviceId }),
    input.request,
  )

  return response.data
}

export async function settleOccurrence(input: SettleInput): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('settlePaymentOccurrence', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function reopenOccurrence(id: string): Promise<PaymentOccurrence> {
  const response = await serverClient.post<PaymentOccurrenceResponse>(
    operationPath('reopenPaymentOccurrence', { id }),
  )

  return response.data
}

export async function correctOccurrence(input: CorrectInput): Promise<PaymentOccurrence> {
  const response = await serverClient.put<PaymentOccurrenceResponse>(
    operationPath('correctPaymentOccurrence', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function deleteOccurrence(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deletePaymentOccurrence', { id }))
}

export interface ReminderInput {
  readonly id: string
  /** `YYYY-MM-DD`, not before today in the zone of the person. */
  readonly date: string
}

export async function setReminder(input: ReminderInput): Promise<PaymentOccurrence> {
  const response = await serverClient.put<PaymentOccurrenceResponse>(
    operationPath('remindPaymentOccurrence', { id: input.id }),
    { date: input.date },
  )

  return response.data
}

export async function cancelReminder(id: string): Promise<PaymentOccurrence> {
  const response = await serverClient.delete<PaymentOccurrenceResponse>(
    operationPath('cancelPaymentOccurrenceReminder', { id }),
  )

  return response.data
}
