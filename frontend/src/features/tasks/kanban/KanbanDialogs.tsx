import type { ReactElement } from 'react'
import { KanbanColumnDialog } from './KanbanColumnDialog'
import { KanbanDeleteColumnDialog } from './KanbanDeleteColumnDialog'
import { KanbanDeleteTaskDialog } from './KanbanDeleteTaskDialog'
import { KanbanDialogKind } from './KanbanDialogState'
import type { KanbanDialogState } from './KanbanDialogState'

interface KanbanDialogsProps {
  readonly listId: string
  readonly state: KanbanDialogState | null
  readonly onClose: () => void
}

/** One dialog owner, so closing the board cannot leave a stale portal behind. */
export function KanbanDialogs({ listId, state, onClose }: KanbanDialogsProps): ReactElement | null {
  if (state === null) {
    return null
  }

  switch (state.kind) {
    case KanbanDialogKind.ADD_COLUMN:
      return <KanbanColumnDialog listId={listId} column={undefined} onClose={onClose} />
    case KanbanDialogKind.RENAME_COLUMN:
      return <KanbanColumnDialog listId={listId} column={state.column} onClose={onClose} />
    case KanbanDialogKind.DELETE_COLUMN:
      return <KanbanDeleteColumnDialog listId={listId} column={state.column} onClose={onClose} />
    case KanbanDialogKind.DELETE_TASK:
      return <KanbanDeleteTaskDialog task={state.task} onClose={onClose} />
  }

  return null
}
