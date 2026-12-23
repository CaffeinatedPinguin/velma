import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import type { GetVaultResponse } from '../../../shared/api/generated/types'
import { getVault } from './vault.api'

export const vaultQueryKey = ['vault'] as const

export function useStoredKey(): UseQueryResult<GetVaultResponse | null> {
  return useQuery({ queryKey: vaultQueryKey, queryFn: getVault })
}
