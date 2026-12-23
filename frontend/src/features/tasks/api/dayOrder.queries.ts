import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult } from '@tanstack/react-query'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { withDayPositions } from '../rows/dayOrder'
import { orderTaskDay } from './tasks.api'
import { invalidateTasks, restoreQueries, taskListsQueryKey } from './tasks.queries'
import type { PreviousQueries } from './tasks.queries'

interface DayOrderContext {
  readonly previous: PreviousQueries<TaskResponse>
}

/**
 * The rows take their new places before the request settles; a failure puts the
 * previous cache back and the settle always reads the server.
 */
export function useOrderTaskDay(): UseMutationResult<
  void,
  Error,
  readonly string[],
  DayOrderContext
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: orderTaskDay,
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: taskListsQueryKey })
      const previous = queryClient.getQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey })

      queryClient.setQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey }, (tasks) =>
        tasks === undefined ? tasks : withDayPositions(tasks, ids),
      )

      return { previous }
    },
    onError: (_error, _ids, context) => {
      restoreQueries(queryClient, context?.previous ?? [])
    },
    onSettled: () => invalidateTasks(queryClient),
  })
}
