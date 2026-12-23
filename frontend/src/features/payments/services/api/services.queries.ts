import {
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  InfiniteData,
  QueryClient,
  UseInfiniteQueryResult,
  UseMutationResult,
  UseQueryResult,
} from '@tanstack/react-query'
import { isNotFoundException } from '../../../../shared/api'
import type {
  NewPaymentServiceRequest,
  PageResponsePaymentServiceOccurrenceResponse,
  PaymentScheduleChangeRequest,
  PaymentServiceItemResponse,
  PaymentServiceReplaceRequest,
  PaymentServiceResponse,
} from '../../../../shared/api/generated/types'
import { tagsQueryKey } from '../../../tags'
import { paymentMethodsQueryKey, paymentsQueryKey } from '../../methods/api/methods.queries'
import {
  changePaymentServiceSchedule,
  createPaymentService,
  deletePaymentService,
  getPaymentService,
  listPaymentServices,
  listServiceHistory,
  renewPaymentService,
  updatePaymentService,
} from './services.api'
import type { ServiceChange, ServiceListState } from './services.api'

/** The prefix of the service lists, details and histories. */
export const servicesQueryKey = [...paymentsQueryKey, 'services'] as const

export function usePaymentServices(
  state: ServiceListState,
): UseQueryResult<PaymentServiceItemResponse[]> {
  return useQuery(
    queryOptions({
      queryKey: [...servicesQueryKey, 'list', state],
      queryFn: () => listPaymentServices(state),
    }),
  )
}

export function usePaymentService(id: string): UseQueryResult<PaymentServiceResponse> {
  return useQuery({
    queryKey: [...servicesQueryKey, 'detail', id],
    queryFn: () => getPaymentService(id),
  })
}

export function useServiceHistory(
  id: string,
): UseInfiniteQueryResult<InfiniteData<PageResponsePaymentServiceOccurrenceResponse>> {
  return useInfiniteQuery({
    queryKey: [...servicesQueryKey, 'history', id],
    queryFn: ({ pageParam }) => listServiceHistory(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })
}

// A service change moves the lists, the details, the history, the tag counters
// and the method lists (the number of services that use a method by default).
function refreshServices(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: servicesQueryKey }),
    queryClient.invalidateQueries({ queryKey: paymentMethodsQueryKey }),
    queryClient.invalidateQueries({ queryKey: tagsQueryKey }),
  ]).then(() => undefined)
}

function refreshWhenMissing(queryClient: QueryClient, error: Error): void {
  if (isNotFoundException(error)) {
    void refreshServices(queryClient)
  }
}

interface ChangeOptions<Input, Output> {
  readonly mutationFn: (input: Input) => Promise<Output>
}

function useServiceMutation<Input, Output>({
  mutationFn,
}: ChangeOptions<Input, Output>): UseMutationResult<Output, Error, Input> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await refreshServices(queryClient)
    },
    // Another tab may have removed the service: the lists show the truth.
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useCreatePaymentService(): UseMutationResult<
  PaymentServiceResponse,
  Error,
  NewPaymentServiceRequest
> {
  return useServiceMutation({ mutationFn: createPaymentService })
}

export function useUpdatePaymentService(): UseMutationResult<
  PaymentServiceResponse,
  Error,
  ServiceChange<PaymentServiceReplaceRequest>
> {
  return useServiceMutation({ mutationFn: updatePaymentService })
}

export function useChangeServiceSchedule(): UseMutationResult<
  PaymentServiceResponse,
  Error,
  ServiceChange<PaymentScheduleChangeRequest>
> {
  return useServiceMutation({ mutationFn: changePaymentServiceSchedule })
}

export function useRenewPaymentService(): UseMutationResult<
  PaymentServiceResponse,
  Error,
  ServiceChange<NewPaymentServiceRequest>
> {
  return useServiceMutation({ mutationFn: renewPaymentService })
}

export function useDeletePaymentService(): UseMutationResult<void, Error, string> {
  return useServiceMutation({ mutationFn: deletePaymentService })
}
