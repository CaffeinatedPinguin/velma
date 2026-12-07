import { screenStatus } from '../api/screenStatus'
import { useTaskOccurrences, useTasks } from '../api/tasks.queries'
import type { TaskListsStatus } from '../model'
import { upcomingWindow } from '../model'
import type { TaskRowToggles } from '../rows/useTaskRowToggles'
import { useTaskRowToggles } from '../rows/useTaskRowToggles'
import type { UpcomingDay } from './groupUpcoming'
import { groupUpcoming } from './groupUpcoming'

export interface UpcomingScreenModel {
  readonly status: TaskListsStatus
  readonly days: readonly UpcomingDay[]
  readonly count: number
  readonly toggles: TaskRowToggles
  readonly retry: () => void
}

/**
 * The Upcoming screen reads one fixed window from the business tomorrow: the
 * tasks whose deadline falls inside it and the occurrences in the same window
 * (spec 4). The open catalog supplies the titles of repeating tasks.
 */
export function useUpcomingScreen(today: string): UpcomingScreenModel {
  const window = upcomingWindow(today)
  const tasks = useTasks({ state: 'OPEN', dueFrom: window.from, dueTo: window.to })
  const occurrences = useTaskOccurrences(window)
  const open = useTasks({ state: 'OPEN' })
  const toggles = useTaskRowToggles()
  const days = groupUpcoming(tasks.data ?? [], occurrences.data ?? [], open.data ?? [], window)
  const count = days.reduce((total, day) => total + day.count, 0)

  return {
    status: screenStatus([tasks, occurrences, open]),
    days,
    count,
    toggles,
    retry: () => {
      void tasks.refetch()
      void occurrences.refetch()
      void open.refetch()
    },
  }
}
