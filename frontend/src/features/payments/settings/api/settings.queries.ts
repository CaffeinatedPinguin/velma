import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import type {
  PaymentSettingsRequest,
  PaymentSettingsResponse,
} from '../../../../shared/api/generated/types'
import { getPaymentSettings, updatePaymentSettings } from './settings.api'

export const paymentSettingsQueryKey = ['payments', 'settings'] as const

const paymentSettingsQueryOptions = queryOptions({
  queryKey: paymentSettingsQueryKey,
  queryFn: getPaymentSettings,
})

export function usePaymentSettings(): UseQueryResult<PaymentSettingsResponse> {
  return useQuery(paymentSettingsQueryOptions)
}

export function useSavePaymentSettings(): UseMutationResult<
  PaymentSettingsResponse,
  Error,
  PaymentSettingsRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updatePaymentSettings,
    // The response is the stored state, so the card shows it without another read.
    onSuccess: (saved) => {
      queryClient.setQueryData(paymentSettingsQueryKey, saved)
    },
  })
}
