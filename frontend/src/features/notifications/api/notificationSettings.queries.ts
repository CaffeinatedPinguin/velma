import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import type {
  GetNotificationSettingsResponse,
  PushoverSettingsRequest,
  PushoverSettingsResponse,
} from '../../../shared/api/generated/types'
import {
  deletePushoverSettings,
  getNotificationSettings,
  savePushoverSettings,
  testPushover,
} from './notificationSettings.api'

export const notificationSettingsQueryKey = ['notifications', 'settings'] as const

const notificationSettingsQueryOptions = queryOptions({
  queryKey: notificationSettingsQueryKey,
  queryFn: getNotificationSettings,
})

export function useNotificationSettings(): UseQueryResult<GetNotificationSettingsResponse> {
  return useQuery(notificationSettingsQueryOptions)
}

// Every change to the stored keys reports the new presence from the server, so
// the block re-reads the status instead of guessing it from the submitted keys.
function useRefreshSettings(): () => void {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: notificationSettingsQueryKey })
  }
}

export function useSavePushoverSettings(): UseMutationResult<
  PushoverSettingsResponse,
  Error,
  PushoverSettingsRequest
> {
  const refresh = useRefreshSettings()

  return useMutation({ mutationFn: savePushoverSettings, onSuccess: refresh })
}

export function useDeletePushoverSettings(): UseMutationResult<void, Error, void> {
  const refresh = useRefreshSettings()

  return useMutation({ mutationFn: deletePushoverSettings, onSuccess: refresh })
}

export function useTestPushover(): UseMutationResult<void, Error, void> {
  return useMutation({ mutationFn: testPushover })
}
