import { useState } from 'react'
import { useVaultHold } from '../../vault'
import { newAppendRequestId } from '../model'

export interface AppendDraft {
  readonly text: string
  readonly requestId: string
  readonly setText: (next: string) => void
  /** Puts a ready text into the draft and returns its key, to send it at once. */
  readonly load: (next: string) => string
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

  useVaultHold(state.text !== '')

  return {
    text: state.text,
    requestId: state.requestId,
    setText: (next) => {
      setState((current) =>
        current.text === next ? current : { text: next, requestId: newAppendRequestId() },
      )
    },
    load: (next) => {
      const requestId = newAppendRequestId()

      setState({ text: next, requestId })

      return requestId
    },
    reset: () => {
      setState(emptyState())
    },
  }
}
