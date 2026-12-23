import type { TaskResponse } from '../../../shared/api/generated/types'
import { screenStatus } from '../api/screenStatus'
import { useTaskOccurrences, useTasks } from '../api/tasks.queries'
import { dueDateWillChange } from '../due/dueShift'
import { TaskListsStatus } from '../model'
import type { OccurrenceItem } from '../rows/occurrenceItems'
import { countedOccurrences, pairOccurrences } from '../rows/occurrenceItems'
import type { TaskRowToggles } from '../rows/useTaskRowToggles'
import { useTaskRowToggles } from '../rows/useTaskRowToggles'
import type { TaskSection } from '../view/taskScreenModel'
import { useTaskSection } from '../view/taskScreenModel'
import type { MoveOverdueModel } from './useMoveOverdue'
import { useMoveOverdue } from './useMoveOverdue'

export interface TodayScreenModel {
  readonly status: TaskListsStatus
  readonly overdue: readonly TaskResponse[]
  readonly movableOverdue: readonly TaskResponse[]
  readonly dueToday: readonly TaskResponse[]
  /** Open tasks without any date; they wait on Today until they get one. */
  readonly undated: readonly TaskResponse[]
  readonly occurrences: readonly OccurrenceItem[]
  readonly occurrenceCount: number
  readonly completed: TaskSection
  readonly count: number
  readonly toggles: TaskRowToggles
  readonly move: MoveOverdueModel
  readonly retry: () => void
}

function excluding(tasks: readonly TaskResponse[], other: readonly TaskResponse[]): TaskResponse[] {
  const ids = new Set(other.map((task) => task.id))

  return tasks.filter((task) => !ids.has(task.id))
}

function isUndated(task: TaskResponse): boolean {
  return (task.startDate ?? task.startAt ?? task.dueDay ?? task.recurrence ?? null) === null
}

function statusWithCompletedCount(
  status: TaskListsStatus,
  countStatus: TaskListsStatus,
): TaskListsStatus {
  if (countStatus === TaskListsStatus.ERROR) {
    return TaskListsStatus.ERROR
  }

  if (countStatus === TaskListsStatus.LOADING && status === TaskListsStatus.READY) {
    return TaskListsStatus.LOADING
  }

  return status
}

/**
 * The Today screen reads the overdue group, the current day's group and the
 * occurrences in the business day; the whole open catalog supplies the titles
 * of repeating tasks, which have no deadline and never enter the day queries.
 * The collapsed "completed today" section reads the completion day on the server.
 */
export function useTodayScreen(today: string): TodayScreenModel {
  const overdue = useTasks({ state: 'OPEN', overdue: true })
  const dueToday = useTasks({ state: 'OPEN', dueFrom: today, dueTo: today })
  const occurrences = useTaskOccurrences({ from: today, to: today })
  const open = useTasks({ state: 'OPEN' })
  const completed = useTaskSection({ state: 'COMPLETED', completedFrom: today, completedTo: today })
  const toggles = useTaskRowToggles()
  const move = useMoveOverdue(today)
  const overdueTasks = overdue.data ?? []
  const todayTasks = excluding(dueToday.data ?? [], overdueTasks)
  const movableOverdue = overdueTasks.filter((task) => dueDateWillChange(task, today))
  const occurrenceItems = pairOccurrences(occurrences.data ?? [], open.data ?? [])
  const occurrenceCount = countedOccurrences(occurrenceItems).length
  const undated = (open.data ?? []).filter(isUndated)
  const status = screenStatus([overdue, dueToday, occurrences, open])

  return {
    status: statusWithCompletedCount(status, completed.countStatus),
    overdue: overdueTasks,
    movableOverdue,
    dueToday: todayTasks,
    undated,
    occurrences: occurrenceItems,
    occurrenceCount,
    completed,
    count: overdueTasks.length + todayTasks.length + undated.length + occurrenceCount,
    toggles,
    move,
    retry: () => {
      void overdue.refetch()
      void dueToday.refetch()
      void occurrences.refetch()
      void open.refetch()
      completed.retry()
    },
  }
}
