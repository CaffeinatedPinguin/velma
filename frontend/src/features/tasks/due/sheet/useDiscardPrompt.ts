import { useState } from 'react'

export interface DiscardPromptState {
  readonly opened: boolean
  readonly requestClose: () => void
  readonly cancel: () => void
}

/** Closing a changed sheet asks first; a clean one closes right away. */
export function useDiscardPrompt(dirty: boolean, onClose: () => void): DiscardPromptState {
  const [opened, setOpened] = useState(false)

  return {
    opened,
    requestClose: () => {
      if (dirty) {
        setOpened(true)

        return
      }

      onClose()
    },
    cancel: () => {
      setOpened(false)
    },
  }
}
