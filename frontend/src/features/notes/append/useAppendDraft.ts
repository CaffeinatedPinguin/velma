import { useState } from 'react'
import { newAppendRequestId } from '../model'

export interface AppendDraft {
  readonly text: string
  readonly requestId: string
  readonly setText: (next: string) => void
  readonly reset: () => void
}

interface DraftState {
  readonly text: string
  readonly requestId: string
}

function emptyState(): DraftState {
  return { text: '', requestId: newAppendRequestId() }
}

/**
 * One idempotency key per draft text: a retry of the same text reuses it, while
 * any new text (or a newly opened composer) gets a fresh one.
 */
export function useAppendDraft(): AppendDraft {
  const [state, setState] = useState<DraftState>(emptyState)
  return {
    text: state.text,
    requestId: state.requestId,
    setText: (next) => {
      setState((current) =>
        current.text === next ? current : { text: next, requestId: newAppendRequestId() },
      )
    },
    reset: () => {
      setState(emptyState())
    },
  }
}
