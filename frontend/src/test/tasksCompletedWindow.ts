import type { GetTasksQuery } from '../shared/api/generated/types'
import { isSet } from './apiValues'

// The completion window filters the day of the completion moment, as the server does in the zone of the person.
export function matchesCompletedWindow(
  completedAt: string | null | undefined,
  filters: GetTasksQuery,
): boolean {
  const from = filters.completedFrom
  const to = filters.completedTo

  if (!isSet(from) && !isSet(to)) {
    return true
  }

  if (!isSet(completedAt)) {
    return false
  }

  const day = completedAt.slice(0, 10)

  if (isSet(from) && day < from) {
    return false
  }

  if (isSet(to) && day > to) {
    return false
  }

  return true
}
