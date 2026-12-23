import { useQuery } from '@tanstack/react-query'
import { businessDateIn, refetchIntervalForBusinessDate } from './businessDate'

const BUSINESS_DATE_QUERY_KEY = 'business-date'

// "Today" in the effective zone of the signed-in person. TanStack Query owns
// the clock: it refetches at the time of the next local midnight (recomputed
// after every fetch) and whenever the tab regains focus, even if the cached
// date is still fresh (ADR 0008, "useBusinessDate").
export function useBusinessDate(timeZone: string): string {
  const query = useQuery({
    queryKey: [BUSINESS_DATE_QUERY_KEY, timeZone],
    queryFn: () => businessDateIn(timeZone),
    // The date is always computable locally, so a new zone has a date at once.
    initialData: () => businessDateIn(timeZone),
    // No staleTime: a date cached before midnight must not be served as fresh
    // on remount or when returning to this zone. The default (always stale)
    // makes TanStack Query refetch it, while initialData still shows a date
    // before that fetch finishes.
    refetchInterval: () => refetchIntervalForBusinessDate(timeZone),
    refetchOnWindowFocus: 'always',
  })

  return query.data
}
