import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { isNotFoundException, toApiException } from '../../../../shared/api'
import type { CreatePaymentOccurrenceRequest } from '../../../../shared/api/generated/types'
import { tagsQueryKey } from '../../../tags'
import { paymentsQueryKey } from '../../methods/api/methods.queries'
import type { PaymentOccurrence } from '../state'
import {
  correctOccurrence,
  createAdditional,
  createOneOff,
  deleteOccurrence,
  getOccurrence,
  cancelReminder,
  reopenOccurrence,
  setReminder,
  settleOccurrence,
} from './occurrences.api'
import type { AdditionalInput, CorrectInput, ReminderInput, SettleInput } from './occurrences.api'

/** The prefix of the occurrence details; one is `[...prefix, 'detail', id]`. */
export const paymentOccurrencesQueryKey = [...paymentsQueryKey, 'occurrences'] as const

const HTTP_CONFLICT = 409

function detailKey(id: string): readonly unknown[] {
  return [...paymentOccurrencesQueryKey, 'detail', id]
}

/** One occurrence for the details; the answer carries its bucket and the computed overdue flag. */
export function useOccurrence(id: string): UseQueryResult<PaymentOccurrence> {
  return useQuery({ queryKey: detailKey(id), queryFn: () => getOccurrence(id) })
}

// Every change of a payment moves the month, the service history, the counters
// of methods and tags, so the whole payments subtree is refreshed.
function refreshPayments(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: paymentsQueryKey })
}

// A conflict or a missing row means what the screen shows is stale.
function refreshWhenStale(queryClient: QueryClient, error: Error): void {
  const exception = toApiException(error)

  if (isNotFoundException(error) || exception.status === HTTP_CONFLICT) {
    void refreshPayments(queryClient)
  }
}

// A one-off payment carries its own tags, so creating or deleting one moves the
// usage counters of the tag catalog too.
function refreshTags(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: tagsQueryKey })
}

function useChange<Input>(
  mutationFn: (input: Input) => Promise<PaymentOccurrence>,
  changesTags = false,
): UseMutationResult<PaymentOccurrence, Error, Input> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: async (occurrence) => {
      queryClient.setQueryData(detailKey(occurrence.id), occurrence)
      await refreshPayments(queryClient)
      if (changesTags) {
        await refreshTags(queryClient)
      }
    },
    onError: (error) => {
      refreshWhenStale(queryClient, error)
    },
  })
}

export function useSettleOccurrence(): UseMutationResult<PaymentOccurrence, Error, SettleInput> {
  return useChange(settleOccurrence)
}

export function useReopenOccurrence(): UseMutationResult<PaymentOccurrence, Error, string> {
  return useChange(reopenOccurrence)
}

export function useCorrectOccurrence(): UseMutationResult<PaymentOccurrence, Error, CorrectInput> {
  return useChange(correctOccurrence)
}

export function useCreateOneOff(): UseMutationResult<
  PaymentOccurrence,
  Error,
  CreatePaymentOccurrenceRequest
> {
  return useChange(createOneOff, true)
}

export function useCreateAdditional(): UseMutationResult<
  PaymentOccurrence,
  Error,
  AdditionalInput
> {
  return useChange(createAdditional)
}

export function useDeleteOccurrence(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteOccurrence,
    onSuccess: async (_none, id) => {
      // The row is gone: its details must not be asked for again.
      queryClient.removeQueries({ queryKey: detailKey(id) })
      await refreshPayments(queryClient)
      await refreshTags(queryClient)
    },
    onError: (error) => {
      refreshWhenStale(queryClient, error)
    },
  })
}

export function useSetReminder(): UseMutationResult<PaymentOccurrence, Error, ReminderInput> {
  return useChange(setReminder)
}

export function useCancelReminder(): UseMutationResult<PaymentOccurrence, Error, string> {
  return useChange(cancelReminder)
}
