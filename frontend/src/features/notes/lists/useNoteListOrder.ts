import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { resolveNoteListMoveIntent } from './model'
import type { MoveDirection, NoteListMoveIntent } from './model'
import { useMoveNoteList } from './noteLists.queries'

export interface NoteListOrderModel {
  readonly failedMove: NoteListMoveIntent | null
  readonly pending: boolean
  readonly moveList: (list: NoteListResponse, direction: MoveDirection) => void
  readonly dropList: (activeId: string, overId: string) => void
  readonly retry: () => void
}

interface MoveCallbacks {
  readonly onSuccess: () => void
  readonly onError: () => void
}

interface SubmitMoveOptions {
  readonly move: ReturnType<typeof useMoveNoteList>
  readonly lists: readonly NoteListResponse[]
  readonly intent: NoteListMoveIntent
  readonly callbacks: MoveCallbacks
  readonly inFlight: RefObject<boolean>
}

function submitMove(options: SubmitMoveOptions): boolean {
  const { move, lists, intent, callbacks, inFlight } = options

  if (move.isPending || inFlight.current) {
    return true
  }

  const targetPosition = resolveNoteListMoveIntent(lists, intent)

  if (targetPosition === null) {
    return false
  }

  inFlight.current = true
  move.mutate(
    { id: intent.id, targetPosition },
    {
      onSuccess: () => {
        inFlight.current = false
        callbacks.onSuccess()
      },
      onError: () => {
        inFlight.current = false
        callbacks.onError()
      },
    },
  )

  return true
}

/** One request at a time; a retry reads the position from the current catalog. */
export function useNoteListOrder(lists: readonly NoteListResponse[]): NoteListOrderModel {
  const move = useMoveNoteList()
  const inFlight = useRef(false)
  const [failedMove, setFailedMove] = useState<NoteListMoveIntent | null>(null)
  const submit = (intent: NoteListMoveIntent): void => {
    setFailedMove(null)
    const callbacks: MoveCallbacks = {
      onSuccess: () => {
        setFailedMove(null)
      },
      onError: () => {
        setFailedMove(intent)
      },
    }

    if (!submitMove({ move, lists, intent, callbacks, inFlight })) {
      setFailedMove(null)
    }
  }

  return {
    failedMove,
    pending: move.isPending,
    moveList: (list, direction) => {
      submit({ kind: 'direction', id: list.id, direction })
    },
    dropList: (activeId, overId) => {
      submit({ kind: 'over', id: activeId, overId })
    },
    retry: () => {
      if (failedMove !== null) {
        submit(failedMove)
      }
    },
  }
}
