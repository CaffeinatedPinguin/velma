import { useState } from 'react'

export interface DiscardGuard {
  /** The question "discard the changes?" is open. */
  readonly asking: boolean
  /** Closes at once when the draft is clean, otherwise asks once. */
  readonly requestClose: () => void
  readonly keepEditing: () => void
}

/** One question on real loss: a changed draft asks before it is dropped. */
export function useDiscardGuard(dirty: boolean, onClose: () => void): DiscardGuard {
  const [asking, setAsking] = useState(false)

  return {
    asking,
    requestClose: () => {
      if (dirty) {
        setAsking(true)

        return
      }

      onClose()
    },
    keepEditing: () => {
      setAsking(false)
    },
  }
}
