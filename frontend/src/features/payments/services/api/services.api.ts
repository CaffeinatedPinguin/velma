import { operationPath, serverClient } from '../../../../shared/api'
import type {
  NewPaymentServiceRequest,
  PageResponsePaymentServiceItemResponse,
  PageResponsePaymentServiceOccurrenceResponse,
  PaymentScheduleChangeRequest,
  PaymentServiceItemResponse,
  PaymentServiceReplaceRequest,
  PaymentServiceResponse,
} from '../../../../shared/api/generated/types'

// The largest page the server allows; one person has a handful of services.
const LIST_PAGE_SIZE = 100

/** The lines of the history that one "Pokaż kolejne" adds. */
export const HISTORY_PAGE_SIZE = 20

/** Which services the list asks for; the server filters by the computed state. */
export const ServiceListState = { ACTIVE: 'ACTIVE', ENDED: 'ENDED', ALL: 'ALL' } as const
export type ServiceListState = (typeof ServiceListState)[keyof typeof ServiceListState]

export interface ServiceChange<Request> {
  readonly id: string
  readonly request: Request
}

async function listPage(
  state: ServiceListState,
  page: number,
): Promise<PageResponsePaymentServiceItemResponse> {
  const params = { state, page, size: LIST_PAGE_SIZE }
  const response = await serverClient.get<PageResponsePaymentServiceItemResponse>(
    operationPath('getPaymentServices', {}),
    { params },
  )

  return response.data
}

/** Loads every page of the services of one state. */
export async function listPaymentServices(
  state: ServiceListState,
): Promise<PaymentServiceItemResponse[]> {
  const first = await listPage(state, 0)
  const services = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    services.push(...(await listPage(state, page)).items)
  }

  return services
}

export async function getPaymentService(id: string): Promise<PaymentServiceResponse> {
  const response = await serverClient.get<PaymentServiceResponse>(
    operationPath('getPaymentService', { id }),
  )

  return response.data
}

export async function listServiceHistory(
  id: string,
  page: number,
): Promise<PageResponsePaymentServiceOccurrenceResponse> {
  const params = { page, size: HISTORY_PAGE_SIZE }
  const response = await serverClient.get<PageResponsePaymentServiceOccurrenceResponse>(
    operationPath('getPaymentServiceOccurrences', { id }),
    { params },
  )

  return response.data
}

export async function createPaymentService(
  request: NewPaymentServiceRequest,
): Promise<PaymentServiceResponse> {
  const response = await serverClient.post<PaymentServiceResponse>(
    operationPath('createPaymentService', {}),
    request,
  )

  return response.data
}

export async function updatePaymentService(
  input: ServiceChange<PaymentServiceReplaceRequest>,
): Promise<PaymentServiceResponse> {
  const response = await serverClient.put<PaymentServiceResponse>(
    operationPath('updatePaymentService', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function changePaymentServiceSchedule(
  input: ServiceChange<PaymentScheduleChangeRequest>,
): Promise<PaymentServiceResponse> {
  const response = await serverClient.post<PaymentServiceResponse>(
    operationPath('changePaymentServiceSchedule', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function renewPaymentService(
  input: ServiceChange<NewPaymentServiceRequest>,
): Promise<PaymentServiceResponse> {
  const response = await serverClient.post<PaymentServiceResponse>(
    operationPath('renewPaymentService', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function deletePaymentService(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deletePaymentService', { id }))
}
