import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'

/** One occurrence together with its repeating task, which carries the title. */
export interface OccurrenceItem {
  readonly occurrence: TaskOccurrenceResponse
  readonly task: TaskResponse
}

/** Only occurrences whose task is in the loaded catalog get a row. */
export function pairOccurrences(
  occurrences: readonly TaskOccurrenceResponse[],
  tasks: readonly TaskResponse[],
): OccurrenceItem[] {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  return occurrences.flatMap((occurrence) => {
    const task = byId.get(occurrence.taskId)
    return task === undefined ? [] : [{ occurrence, task }]
  })
}
