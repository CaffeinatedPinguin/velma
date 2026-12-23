import { operationPath, serverClient } from '../../../../shared/api'
import type {
  CreatePaymentMethodResponse,
  PageResponsePaymentMethodResponse,
  PaymentMethodRequest,
  PaymentMethodResponse,
  UpdatePaymentMethodResponse,
} from '../../../../shared/api/generated/types'

// The largest page the server allows; one person has a handful of methods.
const METHODS_PAGE_SIZE = 100

export interface UpdateMethodInput {
  readonly id: string
  readonly request: PaymentMethodRequest
}

async function listPage(
  retired: boolean,
  page: number,
): Promise<PageResponsePaymentMethodResponse> {
  const params = { retired, page, size: METHODS_PAGE_SIZE }
  const response = await serverClient.get<PageResponsePaymentMethodResponse>(
    operationPath('getPaymentMethods', {}),
    { params },
  )

  return response.data
}

/** Loads every page of the active or of the retired methods; the server orders them by name. */
export async function listPaymentMethods(retired: boolean): Promise<PaymentMethodResponse[]> {
  const first = await listPage(retired, 0)
  const methods = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    methods.push(...(await listPage(retired, page)).items)
  }

  return methods
}

export async function getPaymentMethod(id: string): Promise<PaymentMethodResponse> {
  const response = await serverClient.get<PaymentMethodResponse>(
    operationPath('getPaymentMethod', { id }),
  )

  return response.data
}

export async function createPaymentMethod(
  request: PaymentMethodRequest,
): Promise<CreatePaymentMethodResponse> {
  const response = await serverClient.post<CreatePaymentMethodResponse>(
    operationPath('createPaymentMethod', {}),
    request,
  )

  return response.data
}

export async function updatePaymentMethod(
  input: UpdateMethodInput,
): Promise<UpdatePaymentMethodResponse> {
  const response = await serverClient.put<UpdatePaymentMethodResponse>(
    operationPath('updatePaymentMethod', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function deletePaymentMethod(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deletePaymentMethod', { id }))
}
