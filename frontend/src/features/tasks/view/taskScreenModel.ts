import { useMediaQuery } from '@mantine/hooks'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { screenStatus } from '../api/screenStatus'
import { tasksCountQueryOptions, tasksQueryOptions, useTasks } from '../api/tasks.queries'
import type { TaskFilters } from '../api/tasks.api'
import type { TaskListsStatus } from '../model'
import { PRECISE_POINTER_QUERY, TASK_LIST_ORDER } from '../model'
import type { TaskRowToggles } from '../rows/useTaskRowToggles'
import { useTaskRowToggles } from '../rows/useTaskRowToggles'
import type { TaskArchiveModel } from './useTaskArchive'
import { useTaskArchive } from './useTaskArchive'
import type { TaskOrderModel } from './useTaskOrder'
import { useTaskOrder } from './useTaskOrder'

/** The two screens share one view: a real list keeps the id, the Inbox asks for it by flag. */
export type TaskScreenFilter = { readonly listId: string } | { readonly inbox: true }

const TaskSectionState = {
  COMPLETED: 'COMPLETED',
  ARCHIVED: 'ARCHIVED',
} as const

type TaskSectionState = (typeof TaskSectionState)[keyof typeof TaskSectionState]

/** One collapsed section: the count reads at once, the rows only after expanding. */
export interface TaskSection {
  readonly rows: readonly TaskResponse[]
  readonly status: TaskListsStatus
  readonly countStatus: TaskListsStatus
  readonly total: number | null
  readonly shown: boolean
  readonly show: () => void
  readonly hide: () => void
  readonly retry: () => void
}

/** A collapsed section: the count reads at once, the rows only after expanding. */
export function useTaskSection(filters: TaskFilters): TaskSection {
  const [shown, setShown] = useState(false)
  const rows = useQuery({
    ...tasksQueryOptions(filters),
    enabled: shown,
  })
  const count = useQuery(tasksCountQueryOptions(filters))
  const loaded = shown && rows.data !== undefined ? rows.data.length : null

  return {
    rows: rows.data ?? [],
    status: screenStatus([rows]),
    countStatus: screenStatus([count]),
    total: loaded ?? count.data ?? null,
    shown,
    show: () => {
      setShown(true)
    },
    hide: () => {
      setShown(false)
    },
    retry: () => {
      void rows.refetch()
      void count.refetch()
    },
  }
}

export interface TaskScreenModel {
  readonly status: TaskListsStatus
  readonly open: readonly TaskResponse[]
  readonly completed: TaskSection
  readonly archived: TaskSection
  readonly precisePointer: boolean
  readonly toggles: TaskRowToggles
  readonly order: TaskOrderModel
  readonly archive: TaskArchiveModel
  readonly retryOpen: () => void
}

/**
 * The open card loads at once; the collapsed "Ukończone" and "Zarchiwizowane"
 * sections read only the total from one tiny page and load their rows on the
 * first expansion. The same prefix invalidation refreshes all of them.
 */
export function useTaskScreenModel(filter: TaskScreenFilter): TaskScreenModel {
  const open = useTasks({ state: 'OPEN', sort: TASK_LIST_ORDER, ...filter })
  const completed = useTaskSection({ state: TaskSectionState.COMPLETED, ...filter })
  const archived = useTaskSection({ state: TaskSectionState.ARCHIVED, ...filter })
  const precisePointer = useMediaQuery(PRECISE_POINTER_QUERY, false, {
    getInitialValueInEffect: false,
  })
  const toggles = useTaskRowToggles()
  const order = useTaskOrder(open.data ?? [])
  const archive = useTaskArchive()

  return {
    status: screenStatus([open]),
    open: open.data ?? [],
    completed,
    archived,
    precisePointer,
    toggles,
    order,
    archive,
    retryOpen: () => {
      void open.refetch()
    },
  }
}
