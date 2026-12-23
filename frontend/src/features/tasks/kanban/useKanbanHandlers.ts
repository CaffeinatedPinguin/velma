import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { useTaskRowToggles } from '../rows/useTaskRowToggles'
import type { TaskRowToggles } from '../rows/useTaskRowToggles'
import type { KanbanBoardHandlers } from './KanbanBoardView'
import type { KanbanCardActions } from './KanbanCard'
import type { KanbanColumnActions } from './KanbanColumnMenu'
import { KanbanDialogKind } from './KanbanDialogState'
import type { KanbanDialogState } from './KanbanDialogState'
import { cardMoveFromDrop, menuMoveIntent } from './model'
import type { KanbanBoardData } from './useKanbanBoard'
import type { KanbanColumnMoveModel } from './useKanbanColumnMove'
import { useKanbanColumnMove } from './useKanbanColumnMove'
import type { KanbanMoveModel } from './useKanbanMove'

export interface KanbanHandlersModel {
  readonly handlers: KanbanBoardHandlers
  readonly dialog: KanbanDialogState | null
  readonly closeDialog: () => void
  readonly pending: boolean
  readonly toggles: TaskRowToggles
  readonly columnMove: KanbanColumnMoveModel
}

interface KanbanHandlersInput {
  readonly listId: string
  readonly data: KanbanBoardData
  readonly move: KanbanMoveModel
}

function columnActions(
  columnMove: KanbanColumnMoveModel,
  onDialog: (dialog: KanbanDialogState) => void,
): KanbanColumnActions {
  return {
    pending: columnMove.pending,
    onRename: (column) => {
      onDialog({ kind: KanbanDialogKind.RENAME_COLUMN, column })
    },
    onMoveLeft: (column) => {
      columnMove.request({ columnId: column.id, targetPosition: column.position - 1 })
    },
    onMoveRight: (column) => {
      columnMove.request({ columnId: column.id, targetPosition: column.position + 1 })
    },
    onDelete: (column) => {
      onDialog({ kind: KanbanDialogKind.DELETE_COLUMN, column })
    },
  }
}

function cardActions(
  toggles: TaskRowToggles,
  move: KanbanMoveModel,
  columns: KanbanBoardData['columns'],
  onDialog: (dialog: KanbanDialogState) => void,
): KanbanCardActions {
  return {
    onToggle: (task, completed) => {
      toggles.toggleTask(task, completed)
    },
    onMove: (taskId, columnId) => {
      move.request(menuMoveIntent(taskId, columnId, columns))
    },
    onDelete: (task: TaskResponse) => {
      onDialog({ kind: KanbanDialogKind.DELETE_TASK, task })
    },
  }
}

/**
 * One owner of the board's writes, its dialog and the toggle pending flag, so
 * the screen component stays a rendering of data it receives.
 */
export function useKanbanHandlers({
  listId,
  data,
  move,
}: KanbanHandlersInput): KanbanHandlersModel {
  const toggles = useTaskRowToggles()
  const columnMove = useKanbanColumnMove(listId)
  const [dialog, setDialog] = useState<KanbanDialogState | null>(null)
  const onDialog = (next: KanbanDialogState): void => {
    setDialog(next)
  }
  const handlers: KanbanBoardHandlers = {
    column: columnActions(columnMove, onDialog),
    card: cardActions(toggles, move, data.columns, onDialog),
    onAddColumn: () => {
      setDialog({ kind: KanbanDialogKind.ADD_COLUMN })
    },
    onDrop: (activeId, overId) => {
      if (move.pending) {
        return
      }

      const intent = cardMoveFromDrop(activeId, overId, data.columns)

      if (intent !== null) {
        move.request(intent)
      }
    },
  }

  return {
    handlers,
    dialog,
    closeDialog: () => {
      setDialog(null)
    },
    pending: toggles.pending,
    toggles,
    columnMove,
  }
}
