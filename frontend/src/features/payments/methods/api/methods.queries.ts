import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { isNotFoundException } from '../../../../shared/api'
import type {
  CreatePaymentMethodResponse,
  PaymentMethodRequest,
  PaymentMethodResponse,
  UpdatePaymentMethodResponse,
} from '../../../../shared/api/generated/types'
import {
  createPaymentMethod,
  deletePaymentMethod,
  getPaymentMethod,
  listPaymentMethods,
  updatePaymentMethod,
} from './methods.api'
import type { UpdateMethodInput } from './methods.api'

/** The root of every payments query: lists of methods, one method, and every list that shows one. */
export const paymentsQueryKey = ['payments'] as const

/** The prefix of the method lists and details; a list is `[...prefix, 'list', retired]`. */
export const paymentMethodsQueryKey = [...paymentsQueryKey, 'methods'] as const

function listQueryOptions(retired: boolean) {
  return queryOptions({
    queryKey: [...paymentMethodsQueryKey, 'list', retired],
    queryFn: () => listPaymentMethods(retired),
  })
}

export function usePaymentMethods(retired: boolean): UseQueryResult<PaymentMethodResponse[]> {
  return useQuery(listQueryOptions(retired))
}

export function usePaymentMethod(id: string): UseQueryResult<PaymentMethodResponse> {
  return useQuery({
    queryKey: [...paymentMethodsQueryKey, 'detail', id],
    queryFn: () => getPaymentMethod(id),
  })
}

// A created, changed, retired or removed method changes the choice lists of the
// services and every other payments list that shows a method name, so the whole
// payments subtree is refreshed, not only the lists of this screen.
function refreshPayments(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: paymentsQueryKey })
}

function refreshWhenMissing(queryClient: QueryClient, error: Error): void {
  if (isNotFoundException(error)) {
    void refreshPayments(queryClient)
  }
}

export function useCreatePaymentMethod(): UseMutationResult<
  CreatePaymentMethodResponse,
  Error,
  PaymentMethodRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createPaymentMethod,
    onSuccess: async () => {
      await refreshPayments(queryClient)
    },
  })
}

export function useUpdatePaymentMethod(): UseMutationResult<
  UpdatePaymentMethodResponse,
  Error,
  UpdateMethodInput
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updatePaymentMethod,
    onSuccess: async () => {
      await refreshPayments(queryClient)
    },
    // Another tab may have removed or changed the method: the lists show the truth.
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useDeletePaymentMethod(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deletePaymentMethod,
    onSuccess: async () => {
      await refreshPayments(queryClient)
    },
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}
