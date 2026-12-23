import { TaskListsStatus } from '../model'

/** The part of a query result the screen status needs. */
export interface QueryState {
  readonly isError: boolean
  readonly isPending: boolean
  readonly data: unknown
}

/**
 * A failed refresh keeps the rows that were already loaded; the error state
 * belongs only to a screen that has never received its data (spec 3, 4).
 */
export function screenStatus(queries: readonly QueryState[]): TaskListsStatus {
  if (queries.some((query) => query.isError && query.data === undefined)) {
    return TaskListsStatus.ERROR
  }

  if (queries.some((query) => query.isPending)) {
    return TaskListsStatus.LOADING
  }

  return TaskListsStatus.READY
}
