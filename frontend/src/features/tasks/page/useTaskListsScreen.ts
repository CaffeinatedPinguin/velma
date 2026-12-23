import type { UseQueryResult } from '@tanstack/react-query'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { useActiveTaskLists, useArchivedTaskLists } from '../api/taskLists.queries'
import type { ArchiveTaskListInput } from '../api/taskLists.api'
import { MoveDirection, TaskListsStatus } from '../model'
import type { ArchivedListActions, ListMoveIntent, TaskListRowActions } from '../model'
import { useListArchive } from './useListArchive'
import { useListOrder } from './useListOrder'
import { useNewListFromSearch } from './useNewListFromSearch'
import { useTaskListDialogs } from './useTaskListDialogs'
import type { EditingTaskList, TaskListDialogsModel } from './useTaskListDialogs'
import { useTaskListsScreenFlags } from './useTaskListsScreenFlags'

type ArchiveList = (list: TaskListResponse, archived: boolean) => void
type MoveList = (list: TaskListResponse, direction: MoveDirection) => void

function statusOf(query: UseQueryResult<TaskListResponse[]>): TaskListsStatus {
  // A failed refresh keeps the rows that were already loaded: the error state
  // belongs only to a catalog that has never arrived.
  if (query.isError && query.data === undefined) {
    return TaskListsStatus.ERROR
  }

  if (query.isPending) {
    return TaskListsStatus.LOADING
  }

  return TaskListsStatus.READY
}

function rowActions(
  dialogs: TaskListDialogsModel,
  move: MoveList,
  archive: ArchiveList,
): TaskListRowActions {
  return {
    onRename: dialogs.openRename,
    onMoveUp: (list) => {
      move(list, MoveDirection.UP)
    },
    onMoveDown: (list) => {
      move(list, MoveDirection.DOWN)
    },
    onArchive: (list) => {
      archive(list, true)
    },
    onDelete: dialogs.openDelete,
  }
}

function archivedActions(dialogs: TaskListDialogsModel, archive: ArchiveList): ArchivedListActions {
  return {
    onRestore: (list) => {
      archive(list, false)
    },
    onDelete: dialogs.openDelete,
  }
}

/** A retry of one catalog asks that query again and nothing else. */
function retryQuery(query: UseQueryResult<TaskListResponse[]>): () => void {
  return () => {
    void query.refetch()
  }
}

export interface TaskListsScreenOptions {
  /** The route's search param sent by every "New list" entry in the navigation. */
  readonly newListFromSearch?: boolean
  readonly onNewListClosed?: () => void
}

export interface TaskListsScreenModel {
  readonly status: TaskListsStatus
  readonly archivedStatus: TaskListsStatus
  readonly activeLists: readonly TaskListResponse[]
  readonly archivedLists: readonly TaskListResponse[]
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly editing: EditingTaskList
  readonly deleting: TaskListResponse | null
  readonly notice: string | null
  readonly archivedOpened: boolean
  readonly failedMove: ListMoveIntent | null
  readonly movePending: boolean
  readonly failedArchive: ArchiveTaskListInput | null
  readonly archivePending: boolean
  readonly retryPage: () => void
  readonly retryArchivedLists: () => void
  readonly openNew: () => void
  readonly closeEditor: () => void
  readonly closeDelete: () => void
  readonly handleMissing: () => void
  readonly toggleArchived: () => void
  readonly retryMove: () => void
  readonly retryArchive: () => void
  readonly dropList: (activeId: string, overId: string) => void
  readonly actions: TaskListRowActions
  readonly archivedActions: ArchivedListActions
}

export function useTaskListsScreen(options: TaskListsScreenOptions = {}): TaskListsScreenModel {
  const { newListFromSearch = false, onNewListClosed = () => undefined } = options
  const active = useActiveTaskLists()
  const archived = useArchivedTaskLists()
  const flags = useTaskListsScreenFlags()
  const dialogs = useTaskListDialogs()
  const order = useListOrder(active.data ?? [])
  const archive = useListArchive()

  useNewListFromSearch(newListFromSearch, dialogs.openNew, dialogs.closeNew)
  const archiveList: ArchiveList = (list, nextArchived) => {
    archive.setArchived(list, nextArchived)
  }

  return {
    status: statusOf(active),
    archivedStatus: statusOf(archived),
    activeLists: active.data ?? [],
    archivedLists: archived.data ?? [],
    ...flags,
    ...dialogs,
    closeEditor: () => {
      dialogs.closeEditor()
      onNewListClosed()
    },
    failedMove: order.failedMove,
    movePending: order.pending,
    retryMove: order.retry,
    dropList: order.dropList,
    failedArchive: archive.failed,
    archivePending: archive.pending,
    retryArchive: archive.retry,
    retryPage: retryQuery(active),
    retryArchivedLists: retryQuery(archived),
    actions: rowActions(dialogs, order.moveList, archiveList),
    archivedActions: archivedActions(dialogs, archiveList),
  }
}
