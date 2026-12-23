import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'
import type { TaskDueWindow } from '../model'
import type { OccurrenceItem } from '../rows/occurrenceItems'
import { countedOccurrences, pairOccurrences } from '../rows/occurrenceItems'

interface TaskDay {
  readonly date: string
  readonly task: TaskResponse
}

export interface UpcomingDay {
  readonly date: string
  readonly tasks: readonly TaskResponse[]
  readonly occurrences: readonly OccurrenceItem[]
  readonly count: number
}

function isInWindow(date: string, window: TaskDueWindow): boolean {
  return date >= window.from && date <= window.to
}

// The day comes from the response, the same dueDay the list filters on; a task
// without a day never enters a day group (spec 4).
function taskDays(tasks: readonly TaskResponse[], window: TaskDueWindow): TaskDay[] {
  return tasks.flatMap((task) => {
    const date = task.dueDay

    return date === undefined || date === null || !isInWindow(date, window) ? [] : [{ date, task }]
  })
}

function datesOf(taskItems: readonly TaskDay[], items: readonly OccurrenceItem[]): string[] {
  const dates = new Set(taskItems.map((item) => item.date))

  for (const item of items) {
    dates.add(item.occurrence.date)
  }

  return [...dates].sort()
}

function dayOf(
  date: string,
  taskItems: readonly TaskDay[],
  items: readonly OccurrenceItem[],
): UpcomingDay {
  const tasks = taskItems.filter((item) => item.date === date).map((item) => item.task)
  const occurrences = items.filter((item) => item.occurrence.date === date)

  return {
    date,
    tasks,
    occurrences,
    count: tasks.length + countedOccurrences(occurrences).length,
  }
}

/** The future tasks and occurrences grouped by their day, earliest first (spec 4). */
export function groupUpcoming(
  tasks: readonly TaskResponse[],
  occurrences: readonly TaskOccurrenceResponse[],
  openTasks: readonly TaskResponse[],
  window: TaskDueWindow,
): UpcomingDay[] {
  const taskItems = taskDays(tasks, window)
  const items = pairOccurrences(occurrences, openTasks).filter((item) =>
    isInWindow(item.occurrence.date, window),
  )

  return datesOf(taskItems, items).map((date) => dayOf(date, taskItems, items))
}
